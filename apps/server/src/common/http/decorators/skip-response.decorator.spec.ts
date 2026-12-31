import { Reflector } from '@nestjs/core';
import { SkipResponseTransform } from './skip-response.decorator.js';

@SkipResponseTransform()
class CallbackController {
  inherited(this: void) {}

  @SkipResponseTransform(false)
  wrapped(this: void) {}
}

@SkipResponseTransform(false)
class BusinessController {
  @SkipResponseTransform(true)
  raw(this: void) {}
}

describe('SkipResponseTransform 元数据', () => {
  const reflector = new Reflector();

  it('省略参数时写入布尔值 true', () => {
    expect(reflector.get(SkipResponseTransform, CallbackController)).toBe(true);
  });

  it('未标记的方法本身不写入元数据', () => {
    expect(
      reflector.get(
        SkipResponseTransform,
        CallbackController.prototype.inherited,
      ),
    ).toBeUndefined();
  });

  it('方法显式 false 覆盖类级 true', () => {
    expect(
      reflector.getAllAndOverride(SkipResponseTransform, [
        CallbackController.prototype.wrapped,
        CallbackController,
      ]),
    ).toBe(false);
  });

  it('方法显式 true 覆盖类级 false', () => {
    expect(
      reflector.getAllAndOverride(SkipResponseTransform, [
        BusinessController.prototype.raw,
        BusinessController,
      ]),
    ).toBe(true);
  });
});
