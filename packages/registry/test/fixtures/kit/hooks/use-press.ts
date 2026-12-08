import { useState } from 'react';

export function usePress() {
  return useState(false);
}
