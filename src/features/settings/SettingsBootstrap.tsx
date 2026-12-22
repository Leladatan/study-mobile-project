import { useEffect } from 'react';
import { useAppDispatch } from '../../store/hooks';
import { loadSettingsCommand } from './model/settingsCommands';

export function SettingsBootstrap() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    void dispatch(loadSettingsCommand());
  }, [dispatch]);

  return null;
}
