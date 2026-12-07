import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button';
import { PageTransition } from '../components/motion';
import { useAuth, homeFor } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  return (
    <PageTransition className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <motion.p
        className="font-mono text-6xl font-semibold text-accent"
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        404
      </motion.p>
      <h1 className="mt-4 text-3xl">We could not find that page.</h1>
      <p className="mt-3 max-w-sm text-muted">The link might be old, or the page has moved.</p>
      <Button to={user ? homeFor(user) : '/'} className="mt-8">
        <ArrowLeft className="h-4 w-4" /> Go back home
      </Button>
    </PageTransition>
  );
}
