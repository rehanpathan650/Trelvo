import { toast } from 'sonner';
import { useUpdateProfile } from '../../../hooks/queries';
import { errorMessage, fieldErrors } from '../../../lib/api';

// Shared submit handler for the form-based steps: PATCH, map server field
// errors back onto the form, move on if it worked.
export function useStepSave({ setError, onNext }) {
  const update = useUpdateProfile();

  const save = async (values) => {
    try {
      await update.mutateAsync(values);
      toast.success('Saved');
      onNext();
    } catch (err) {
      const fields = fieldErrors(err);
      const entries = Object.entries(fields);
      // Server paths look like "location.city"; our forms use the last segment.
      entries.forEach(([path, message]) => setError(path.split('.').pop(), { message }));
      if (!entries.length) toast.error(errorMessage(err, "Couldn't save your changes"));
    }
  };

  return { save, saving: update.isPending };
}
