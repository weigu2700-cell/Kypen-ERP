import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  getHello(): string {
    this.logger.log({
      event: 'app.hello',
      msg: '收到应用测试请求',
    });

    return 'Hello World!';
  }
}
