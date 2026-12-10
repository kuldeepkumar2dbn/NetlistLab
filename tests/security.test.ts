import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  detectVideoFormatByMagicBytes,
  generateSafeVideoStoragePath,
  parseVideoEmbedUrl,
  sanitizeExternalUrl,
  sanitizeTextInput,
  scanBinaryForThreats,
  scanForLeakedSecrets,
  validateEmbedUrl,
} from '../src/lib/security.ts';

describe('Security Helpers (URL, Embed Allowlist, Text Sanitization)', () => {
  it('sanitizeExternalUrl allows only valid https:// URLs and blocks dangerous schemes', () => {
    assert.equal(sanitizeExternalUrl('https://github.com/kuldeepkumar2dbn/NetlistLab'), 'https://github.com/kuldeepkumar2dbn/NetlistLab');
    assert.equal(sanitizeExternalUrl('http://insecure.example.com'), null);
    assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
    assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
    assert.equal(sanitizeExternalUrl('vbscript:msgbox(1)'), null);
    assert.equal(sanitizeExternalUrl('file:///etc/passwd'), null);
    assert.equal(sanitizeExternalUrl('https://example.com/<script>'), null);
  });

  it('validateEmbedUrl strictly allowlists Wokwi, Tinkercad, and CircuitVerse', () => {
    assert.equal(
      validateEmbedUrl('https://wokwi.com/projects/482198320689483777'),
      'https://wokwi.com/projects/482198320689483777',
    );
    assert.equal(
      validateEmbedUrl('https://www.tinkercad.com/things/abc123XYZ'),
      'https://www.tinkercad.com/embed/abc123XYZ',
    );
    assert.equal(
      validateEmbedUrl('https://circuitverse.org/simulator/embed/98765'),
      'https://circuitverse.org/simulator/embed/98765',
    );
    assert.equal(validateEmbedUrl('https://evil.example.com/projects/123'), null);
    assert.equal(validateEmbedUrl('<iframe src="https://wokwi.com/projects/123"></iframe>'), null);
  });

  it('sanitizeTextInput strips control chars and enforces max length', () => {
    assert.equal(sanitizeTextInput('  Hello\x00\x07World  ', 50), 'HelloWorld');
    assert.equal(sanitizeTextInput('abcdef', 4), 'abcd');
    assert.equal(sanitizeTextInput('Line 1\nLine 2', 50), 'Line 1\nLine 2');
  });

  it('parseVideoEmbedUrl converts YouTube, Shorts, Loom, and Vimeo URLs and rejects unsafe domains', () => {
    assert.equal(
      parseVideoEmbedUrl('https://www.youtube.com/watch?v=Ke90Tje7VS0')?.embedUrl,
      'https://www.youtube-nocookie.com/embed/Ke90Tje7VS0',
    );
    assert.equal(
      parseVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ')?.embedUrl,
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
    assert.equal(
      parseVideoEmbedUrl('https://www.youtube.com/shorts/8mAITcNt710')?.embedUrl,
      'https://www.youtube-nocookie.com/embed/8mAITcNt710',
    );
    assert.equal(
      parseVideoEmbedUrl('https://www.loom.com/share/abc123def456')?.embedUrl,
      'https://www.loom.com/embed/abc123def456',
    );
    assert.equal(
      parseVideoEmbedUrl('https://vimeo.com/76979871')?.embedUrl,
      'https://player.vimeo.com/video/76979871',
    );
    assert.equal(parseVideoEmbedUrl('https://evil.example.com/watch?v=123456'), null);
    assert.equal(parseVideoEmbedUrl('javascript:alert(1)'), null);
  });

  it('detectVideoFormatByMagicBytes and scanBinaryForThreats accept valid MP4/WebM and block executables/polyglots', () => {
    // Valid MP4 header: 24-byte 'ftypisom' box
    const validMp4 = new Uint8Array([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70,
      0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00,
    ]);
    assert.equal(detectVideoFormatByMagicBytes(validMp4), 'mp4');
    assert.equal(scanBinaryForThreats(validMp4).safe, true);

    // Valid WebM header: EBML 0x1A 0x45 0xDF 0xA3 + 'webm' DocType
    const validWebm = new Uint8Array([
      0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81,
      0x01, 0x42, 0x82, 0x84, 0x77, 0x65, 0x62, 0x6d,
    ]);
    assert.equal(detectVideoFormatByMagicBytes(validWebm), 'webm');
    assert.equal(scanBinaryForThreats(validWebm).safe, true);

    // Windows PE executable (MZ)
    const peExe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x66, 0x74, 0x79, 0x70, 0, 0, 0, 0, 0, 0, 0, 0]);
    assert.equal(scanBinaryForThreats(peExe).safe, false);

    // Polyglot MP4 with <script> in tail
    const xssTail = new TextEncoder().encode('<script>alert(1)</script>');
    assert.equal(scanBinaryForThreats(validMp4, xssTail).safe, false);

    // Safe UUID path ignores user filenames
    const path = generateSafeVideoStoragePath('user_123', 'mp4');
    assert.match(path, /^user_123\/videos\/[a-zA-Z0-9-]+\.mp4$/);
  });

  it('scanForLeakedSecrets flags leaked API keys and private keys with masked previews', () => {
    const res1 = scanForLeakedSecrets('const key = "AIzaSyDummyGoogleApiKey1234567890abcdef";');
    assert.equal(res1.hasSecrets, true);
    assert.equal(res1.findings[0]?.type, 'Google / Gemini / Firebase API Key');

    const res2 = scanForLeakedSecrets('-----BEGIN PRIVATE KEY-----\nMIIEv...');
    assert.equal(res2.hasSecrets, true);

    const clean = scanForLeakedSecrets('ESP32-S3 with Arduino IDE and 10k resistor');
    assert.equal(clean.hasSecrets, false);
  });
});
