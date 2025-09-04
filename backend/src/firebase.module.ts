import { Module } from '@nestjs/common';
import * as admin from 'firebase-admin';

function initFirebaseAdmin() {
   
}

@Module({
    providers: [
        {
            provide: 'FIREBASE_ADMIN_APP',
            useFactory: () => initFirebaseAdmin(),
        },
    ],
    exports: ['FIREBASE_ADMIN_APP'],
})
export class FirebaseAdminModule { }
