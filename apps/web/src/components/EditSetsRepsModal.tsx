import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check } from 'lucide-react';
import { LoadingButton } from './ui';
import { setsRepsSchema, SetsRepsFormData, type WeightUnit} from '@fit-nation/shared';
import { useModalTransition } from '../utils/animations';

interface EditSetsRepsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSets: number;
  initialMinReps: number;
  initialMaxReps: number;
  /** Null leaves the Weight box out: there is no weight to set here. */
  initialWeight: string | null;
  onSave: (sets: number, minReps: number, maxReps: number, weight: string) => void;
  isLoading?: boolean;
  exerciseName?: string;
  weightUnit: WeightUnit;
}

export function EditSetsRepsModal({
  isOpen,
  onClose,
  initialSets,
  initialMinReps,
  initialMaxReps,
  initialWeight,
  onSave,
  isLoading = false,
  exerciseName,
  weightUnit
}: EditSetsRepsModalProps) {
  const { backdrop, panel } = useModalTransition();
  const {
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<SetsRepsFormData>({
    resolver: zodResolver(setsRepsSchema),
    defaultValues: {
      sets: initialSets,
      minReps: initialMinReps,
      maxReps: initialMaxReps,
      weight: initialWeight ?? '',
    },
    mode: 'onChange',
  });

  // Reset form when modal opens with new values
  useEffect(() => {
    if (isOpen) {
      reset({
        sets: initialSets,
        minReps: initialMinReps,
        maxReps: initialMaxReps,
        weight: initialWeight ?? '',
      });
    }
  }, [isOpen, initialSets, initialMinReps, initialMaxReps, initialWeight, reset]);

  const onSubmit = async (data: SetsRepsFormData) => {
    await onSave(data.sets, data.minReps, data.maxReps, data.weight || '');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div 
            {...backdrop}
            onClick={onClose} 
            className="fixed inset-0 bg-black/80  " 
            style={{ zIndex: 10000 }} 
          />

          {/* Modal */}
          <motion.div 
            {...panel}
            className="fixed inset-4 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-sm" 
            style={{ zIndex: 10001 }}
          >
            <div 
              className="  border rounded-3xl shadow-2xl overflow-hidden"
              style={{ 
                backgroundColor: 'var(--color-bg-modal)',
                borderColor: 'var(--color-border)'
              }}
            >
              <div className="p-6">
                {/* Header */}
                <div className="mb-6">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h2 
                        className="text-xl font-bold bg-clip-text text-transparent"
                        style={{ backgroundImage: 'linear-gradient(to right, var(--color-primary), var(--color-secondary))' }}
                      >
                        Edit Sets & Reps
                      </h2>
                      {exerciseName && (
                        <p 
                          className="text-sm mt-1"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          {exerciseName}
                        </p>
                      )}
                    </div>
                    <button 
                      onClick={onClose} 
                      className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors ml-4"
                    >
                      <X size={20} style={{ color: 'var(--color-text-secondary)' }} />
                    </button>
                  </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit(onSubmit)}>
                  <div className="space-y-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        Sets
                      </label>
                      <div 
                        className="w-full px-4 py-3 border rounded-xl transition-all"
                        style={{ 
                          backgroundColor: 'var(--color-bg-elevated)',
                          borderColor: errors.sets ? '#f87171' : 'var(--color-border)',
                          color: 'var(--color-text-primary)'
                        }}
                      >
                        <Controller
                          name="sets"
                          control={control}
                          render={({ field }) => (
                            <input
                              type="number"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              className="w-full bg-transparent border-0 outline-none p-4"
                              value={field.value?.toString() || ''}
                              onChange={e => {
                                const val = e.target.value;
                                field.onChange(val ? parseInt(val, 10) || 0 : 0);
                              }}
                            />
                          )}
                        />
                      </div>
                      {errors.sets && <p className="text-xs text-red-400 mt-1">{errors.sets.message}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                        Reps
                      </label>
                      <div className="flex items-start gap-3">
                        <div className="flex-1">
                          <p className="text-xs mb-1.5" style={{ color: 'var(--color-text-muted)' }}>Min</p>
                          <div
                            className="w-full px-4 py-3 border rounded-xl transition-all"
                            style={{
                              backgroundColor: 'var(--color-bg-elevated)',
                              borderColor: errors.minReps ? '#f87171' : 'var(--color-border)',
                              color: 'var(--color-text-primary)'
                            }}
                          >
                            <Controller
                              name="minReps"
                              control={control}
                              render={({ field }) => (
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  className="w-full bg-transparent border-0 outline-none p-4"
                                  value={field.value?.toString() || ''}
                                  onChange={e => {
                                    const val = e.target.value;
                                    field.onChange(val ? parseInt(val, 10) || 0 : 0);
                                  }}
                                />
                              )}
                            />
                          </div>
                          {errors.minReps && <p className="text-xs text-red-400 mt-1">{errors.minReps.message}</p>}
                        </div>
                        <div className="flex-1">
                          <p className="text-xs mb-1.5" style={{ color: 'var(--color-text-muted)' }}>Max</p>
                          <div
                            className="w-full px-4 py-3 border rounded-xl transition-all"
                            style={{
                              backgroundColor: 'var(--color-bg-elevated)',
                              borderColor: errors.maxReps ? '#f87171' : 'var(--color-border)',
                              color: 'var(--color-text-primary)'
                            }}
                          >
                            <Controller
                              name="maxReps"
                              control={control}
                              render={({ field }) => (
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  className="w-full bg-transparent border-0 outline-none p-4"
                                  value={field.value?.toString() || ''}
                                  onChange={e => {
                                    const val = e.target.value;
                                    field.onChange(val ? parseInt(val, 10) || 0 : 0);
                                  }}
                                />
                              )}
                            />
                          </div>
                          {errors.maxReps && <p className="text-xs text-red-400 mt-1">{errors.maxReps.message}</p>}
                        </div>
                      </div>
                    </div>
                    {initialWeight != null && (
                      <div>
                        <label className="block text-sm font-medium mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                          Weight ({weightUnit})
                        </label>
                        <div
                          className="w-full px-4 py-3 border rounded-xl transition-all"
                          style={{
                            backgroundColor: 'var(--color-bg-elevated)',
                            borderColor: errors.weight ? '#f87171' : 'var(--color-border)',
                            color: 'var(--color-text-primary)'
                          }}
                        >
                          <Controller
                            name="weight"
                            control={control}
                            render={({ field }) => (
                              <input
                                type="number"
                                inputMode="decimal"
                                step="0.01"
                                className="w-full bg-transparent border-0 outline-none p-4"
                                value={field.value || ''}
                                onChange={e => {
                                  const val = e.target.value;
                                  field.onChange(val ? parseFloat(val).toString() || '0' : '0');
                                }}
                              />
                            )}
                          />
                        </div>
                        {errors.weight && <p className="text-xs text-red-400 mt-1">{errors.weight.message}</p>}
                      </div>
                    )}
                  </div>

                  {/* Save Button */}
                  <LoadingButton
                    type="submit"
                    isLoading={isSubmitting || isLoading}
                    loadingText="Saving..."
                    disabled={!isValid || isSubmitting || isLoading}
                    className="w-full py-3 rounded-xl font-bold text-white shadow-lg transition-shadow relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: isValid 
                        ? 'linear-gradient(to right, var(--color-primary), color-mix(in srgb, var(--color-primary) 80%, transparent))'
                        : 'var(--color-bg-elevated)',
                      boxShadow: isValid ? '0 10px 25px color-mix(in srgb, var(--color-primary) 25%, transparent)' : 'none'
                    }}
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <Check size={20} />
                      Save Changes
                    </span>
                    {isValid && (
                      <div 
                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" 
                        style={{ background: 'linear-gradient(to right, var(--color-secondary), var(--color-primary))' }}
                      />
                    )}
                  </LoadingButton>
                </form>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
