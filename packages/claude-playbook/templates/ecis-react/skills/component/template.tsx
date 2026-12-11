/**
 * Component template — bu faylı kopyalama, yalnız nümunə kimi bax.
 * /component skill-i bu template-ə əsasən yeni komponent yaradır.
 */

import { useTranslation } from 'react-i18next';

// Xarici paketlər
import { Button, Spin } from 'antd';

// Internal paketlər (~ alias)
// import { useQuery } from '~/packages/core/hooks';

// Feature-daxili importlar (relative)
// import { someHelper } from './helpers';

// Type importlar
// import type { SomeType } from './types';

// ──────────────────────────────────────────
// Types
// ──────────────────────────────────────────

interface TemplateComponentProps {
  /** Component ID-si */
  id: string;
  /** Yüklənmə vəziyyəti */
  isLoading?: boolean;
  /** Seçim hadisəsi */
  onSelect?: (id: string) => void;
}

// ──────────────────────────────────────────
// Component
// ──────────────────────────────────────────

export const TemplateComponent = ({
  id,
  isLoading = false,
  onSelect,
}: TemplateComponentProps) => {
  const { t } = useTranslation();

  // Handlers
  function onClick() {
    onSelect?.(id);
  }

  // Loading state
  if (isLoading) {
    return <Spin />;
  }

  return (
    <div>
      <Button onClick={onClick}>{t('common.select')}</Button>
    </div>
  );
};
