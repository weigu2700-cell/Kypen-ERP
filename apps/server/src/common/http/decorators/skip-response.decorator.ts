import { Reflector } from '@nestjs/core';

export const SkipResponseTransform = Reflector.createDecorator<boolean>({
  key: 'skipResponseTransform',
  transform: (value: boolean | undefined) => value ?? true,
});
