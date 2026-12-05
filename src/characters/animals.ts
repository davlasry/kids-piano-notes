import type { SfxName } from '../audio/types';
import type { AnimalId } from './types';

export interface AnimalInfo {
  name: string;
  fullName: string;
  /** Avatar circle fill (JMap / JungleHome cards). */
  color: string;
  call: SfxName;
}

export const ANIMALS: Record<AnimalId, AnimalInfo> = {
  lion: { name: 'Leo', fullName: 'Leo the lion', color: '#FFB547', call: 'call.lion' },
  parrot: { name: 'Kiki', fullName: 'Kiki the parrot', color: '#FF6B6B', call: 'call.parrot' },
  elephant: { name: 'Ella', fullName: 'Ella the elephant', color: '#B7C4D9', call: 'call.elephant' },
  monkey: { name: 'Momo', fullName: 'Momo the monkey', color: '#C79A6B', call: 'call.monkey' },
  frog: { name: 'Frog', fullName: 'Frog', color: '#3DDC84', call: 'call.frog' },
};

export const ANIMAL_IDS = Object.keys(ANIMALS) as AnimalId[];
