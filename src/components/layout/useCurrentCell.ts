import { useLocation } from 'react-router-dom';
import { findCellByPath } from '../../config/menu';

export function useCurrentCell() {
  return findCellByPath(useLocation().pathname);
}
