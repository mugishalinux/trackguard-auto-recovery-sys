// push.service.ts
import { Injectable, Logger } from '@nestjs/common';
import * as admin from 'firebase-admin';

@Injectable()
export class PushService {
    private readonly logger = new Logger(PushService.name);
    private inited = false;

    private initOnce() {
        if (this.inited) return;
        admin.initializeApp({
            // set GOOGLE_APPLICATION_CREDENTIALS env var to your service account json
            credential: admin.credential.applicationDefault(),
            // or:
            // credential: admin.credential.cert(require('/absolute/path/service-account.json')),
        });
        this.inited = true;
    }

    private readonly log = new Logger(PushService.name);

    async sendToTokens(
        tokens: string[],
        title: string,
        body: string,
        data: Record<string, string> = {},
    ) {
        if (!tokens?.length) {
            this.log.warn('sendToTokens called with empty tokens');
            return { successCount: 0, failureCount: 0 };
        }

        const resp = await admin.messaging().sendEachForMulticast({
            tokens,
            notification: { title, body },
            data, // e.g. { screen: 'requests' }
            android: {
                priority: 'high',
                notification: {
                    channelId: 'high_importance_channel',
                    sound: 'default',
                },
            },
            apns: { payload: { aps: { sound: 'default' } } },
        });

        this.log.log(
            `FCM multicast: success=${resp.successCount} failure=${resp.failureCount}`,
        );
        resp.responses.forEach((r, i) => {
            if (!r.success) this.log.error(`token[${i}] error: ${r.error?.message}`);
        });

        return resp;
    }

    // Optional helper for single-token sends
    async sendToToken(
        token: string,
        title: string,
        body: string,
        data: Record<string, string> = {},
    ) {
        this.initOnce();
        const message: admin.messaging.Message = {
            token,
            notification: { title, body },
            data,
            android: {
                priority: 'high',
                notification: {
                    channelId: 'high_importance_channel',
                    sound: 'default',
                },
            },
            apns: { payload: { aps: { sound: 'default' } } },
        };
        await admin.messaging().send(message);
    }
}
