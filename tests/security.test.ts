import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  sanitizeExternalUrl,
  sanitizeTextInput,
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
});
