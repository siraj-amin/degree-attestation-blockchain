'use strict';

const { Wallets, Gateway } = require('fabric-network');
const path = require('path');
const fs = require('fs');

async function main() {
    try {
        const ccpPath = path.resolve(
            __dirname,
            'organizations',
            'peerOrganizations',
            'org1.example.com',
            'connection-org1.json'
        );
        const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));

        const walletPath = path.join(process.cwd(), 'wallet');
        const wallet = await Wallets.newFileSystemWallet(walletPath);

        const gateway = new Gateway();
        await gateway.connect(ccp, {
            wallet,
            identity: 'admin',
            discovery: { enabled: true, asLocalhost: true }
        });

        const network = await gateway.getNetwork('degreechannel');
        const contract = network.getContract('degreecc');

        console.log('Submitting IssueDegree transaction...');
        const result = await contract.submitTransaction(
            'IssueDegree',
            'DEG010',
            'Test Student EC2',
            'hash_ec2_test',
            'BSc Test Degree',
            'Test University',
            '2026-06-14',
            'sha256_test_hash'
        );

        console.log('Transaction submitted successfully!');
        console.log('Result:', result.toString());

        await gateway.disconnect();

    } catch (error) {
        console.error(`Failed to submit transaction: ${error}`);
        process.exit(1);
    }
}

main();
