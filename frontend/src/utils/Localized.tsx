import React, { type ReactNode } from 'react';
import { useStore } from '../store/useStore';
import { localizeNode } from './i18n';

export const Localized: React.FC<{ children: ReactNode }> = ({ children }) => {
  const language = useStore((state) => state.profile.language);
  return <>{localizeNode(children, language)}</>;
};
