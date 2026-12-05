import type { JSX } from 'react';
import type { AnimalId, CharacterProps } from './types';
import { Kiki } from './Kiki';
import { Leo } from './Leo';
import { Ella } from './Ella';
import { Momo } from './Momo';
import { Frog } from './Frog';

export const CHARACTER_COMPONENTS: Record<AnimalId, (p: CharacterProps) => JSX.Element> = {
  lion: Leo,
  parrot: Kiki,
  elephant: Ella,
  monkey: Momo,
  frog: Frog,
};

export function Character({ animal, ...props }: CharacterProps & { animal: AnimalId }) {
  const C = CHARACTER_COMPONENTS[animal];
  return <C {...props} />;
}
