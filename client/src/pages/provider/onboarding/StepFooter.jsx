import { ArrowLeft, ArrowRight } from 'lucide-react';
import Button from '../../../components/ui/Button';

export default function StepFooter({
  onBack,
  isFirst,
  loading,
  readOnly,
  nextLabel = 'Save & continue',
  onNext,
  type = 'submit',
}) {
  return (
    <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
      {isFirst ? (
        <span />
      ) : (
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      )}
      {readOnly ? (
        <Button type="button" variant="secondary" onClick={onNext}>
          Next <ArrowRight className="h-4 w-4" />
        </Button>
      ) : (
        <Button type={type} onClick={type === 'button' ? onNext : undefined} loading={loading}>
          {nextLabel} <ArrowRight className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
