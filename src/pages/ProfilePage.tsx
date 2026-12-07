import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Code2, ExternalLink, User } from 'lucide-react';
import { ProjectCard } from '../components/project/ProjectCard';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { SAMPLE_PROJECTS } from '../data/sampleCatalog';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { PublicProject } from '../lib/types';
import { isValidHttpUrl } from '../lib/validation';

interface PublicProfileData {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  website_url: string | null;
  github_url: string | null;
  skills: string[];
}

export function ProfilePage() {
  const { username = '' } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const cleanUsername = username.toLowerCase();

    if (!isSupabaseConfigured || !supabase) {
      const matchingProjects = SAMPLE_PROJECTS.filter(
        (p) => p.status === 'published' && p.author.username === cleanUsername,
      );
      if (matchingProjects.length > 0) {
        const author = matchingProjects[0]!.author;
        setProfile({
          id: author.id,
          username: author.username,
          display_name: author.display_name,
          bio: 'Builder sharing practical engineering and software projects.',
          website_url: null,
          github_url: null,
          skills: Array.from(new Set(matchingProjects.flatMap((p) => p.technologies))),
        });
        setProjects(matchingProjects);
      } else {
        setProfile(null);
        setProjects([]);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    supabase
      .from('profiles')
      .select('id, username, display_name, bio, website_url, github_url, skills')
      .eq('username', cleanUsername)
      .eq('is_suspended', false)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          setLoadError('Unable to load this profile right now.');
        } else {
          setProfile((data as PublicProfileData) ?? null);
        }
        setLoading(false);
      });
  }, [username]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState title="Failed to load profile" description={loadError} />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          title="Profile not found"
          description="This user profile does not exist or is currently unavailable."
          action={
            <Link to="/projects">
              <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Explore Projects
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const safeWebsite =
    profile.website_url && isValidHttpUrl(profile.website_url) ? profile.website_url : null;
  const safeGithub =
    profile.github_url && isValidHttpUrl(profile.github_url) ? profile.github_url : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Card padding="lg">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <User className="h-8 w-8" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{profile.display_name}</h1>
              <p className="text-sm text-slate-500">@{profile.username}</p>
              {profile.bio && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700">
                  {profile.bio}
                </p>
              )}
              {profile.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {profile.skills.map((skill) => (
                    <Badge key={skill} variant="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {(safeWebsite || safeGithub) && (
            <div className="flex flex-wrap gap-2">
              {safeWebsite && (
                <a href={safeWebsite} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                    Website
                  </Button>
                </a>
              )}
              {safeGithub && (
                <a href={safeGithub} target="_blank" rel="noopener noreferrer">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Code2 className="h-3.5 w-3.5" />}
                    rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                  >
                    GitHub
                  </Button>
                </a>
              )}
            </div>
          )}
        </div>
      </Card>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-slate-900">
          Published Projects ({projects.length})
        </h2>
        {projects.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No published projects yet"
              description="This builder has not published any public projects yet."
            />
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
