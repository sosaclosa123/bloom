// Body window for a day (steps, exercise, weight), opened from the Today list.
import { useState } from 'react';
import { newMeta } from '../shared/db';
import { forDate } from '../shared/health';
import type { HealthBody, ISODate } from '../shared/types';
import { Button, Field, Modal } from './common';
import { NumBox, useHealth } from './healthUi';
import { useBloom } from './store';

/** Steps, exercise and weight for the day in one window (same record as the Body tab). */
export function BodyEdit({ date, onClose }: { date: ISODate; onClose: () => void }) {
  const { t, save } = useBloom();
  const { all } = useHealth();
  const cur: HealthBody = forDate(all, 'body', date) ?? { ...newMeta(), kind: 'body', date, weightKg: null, exerciseMin: null, steps: null };
  const [f, setF] = useState(cur);
  return (
    <Modal
      title={t('hlEditBody')}
      onClose={onClose}
      width={420}
      footer={
        <>
          <span className="spacer" />
          <Button variant="ghost" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              save('health', f);
              onClose();
            }}
          >
            {t('save')}
          </Button>
        </>
      }
    >
      <div className="hl-form">
        <Field label={t('hlSteps')}>
          <NumBox value={f.steps} onChange={(steps) => setF({ ...f, steps })} min={0} max={100000} label={t('hlSteps')} />
        </Field>
        <Field label={t('hlExercise')}>
          <NumBox value={f.exerciseMin} onChange={(exerciseMin) => setF({ ...f, exerciseMin })} min={0} max={1440} unit={t('hlUnitMin')} label={t('hlExercise')} />
        </Field>
        <Field label={t('hlWeight')}>
          <NumBox value={f.weightKg} onChange={(weightKg) => setF({ ...f, weightKg })} min={20} max={400} step={0.1} unit={t('hlUnitKg')} label={t('hlWeight')} />
        </Field>
      </div>
    </Modal>
  );
}
