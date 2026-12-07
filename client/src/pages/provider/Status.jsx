import PageHeader from '../../components/layout/PageHeader';
import Skeleton from '../../components/ui/Skeleton';
import Button from '../../components/ui/Button';
import { useMyProfile } from '../../hooks/queries';
import { StatusHero, Timeline, Journey } from './ProviderHome';
import { useAuth } from '../../context/AuthContext';

export default function Status() {
  const { data, isLoading, isError, refetch } = useMyProfile();
  const { user } = useAuth();

  return (
    <>
      <PageHeader
        title="Application status"
        description="Where your application is, and everything that has happened to it."
        breadcrumbs={[{ label: 'Overview', to: '/app' }, { label: 'Application status' }]}
      />
      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-56" />
          <Skeleton className="h-64" />
        </div>
      ) : isError ? (
        <div className="card p-10 text-center">
          <p className="text-lg">We couldn't load your application.</p>
          <Button className="mt-4" variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <StatusHero provider={data.provider} completion={data.completion} />
          <Journey status={data.provider.status} email={user.email} />
          <Timeline history={data.provider.history} />
        </div>
      )}
    </>
  );
}
