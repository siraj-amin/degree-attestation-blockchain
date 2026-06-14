'use strict';

const { Wallets } = require('fabric-network');
const fs = require('fs');
const path = require('path');

async function main() {
    try {
        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);

        const identity = await wallet.get('admin');
        if (identity) {
            console.log('An identity for the admin user "admin" already exists in the wallet');
            return;
        }

        const credPath = path.join(
            process.cwd(),
            'organizations',
            'peerOrganizations',
            'org1.example.com',
            'users',
            'Admin@org1.example.com',
            'msp'
        );

        const certPath = path.join(credPath, 'signcerts');
        const keyPath = path.join(credPath, 'keystore');

        const certFile = fs.readdirSync(certPath)[0];
        const keyFile = fs.readdirSync(keyPath)[0];

        const cert = fs.readFileSync(path.join(certPath, certFile)).toString();
        const key = fs.readFileSync(path.join(keyPath, keyFile)).toString();

        const x509Identity = {
            credentials: {
                certificate: cert,
                privateKey: key,
            },
            mspId: 'Org1MSP',
            type: 'X.509',
        };

        await wallet.put('admin', x509Identity);
        console.log('Successfully imported admin identity into the wallet');

    } catch (error) {
        console.error(`Failed to import admin identity: ${error}`);
        process.exit(1);
    }
}

main();
