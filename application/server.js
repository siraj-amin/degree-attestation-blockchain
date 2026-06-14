'use strict';

const express = require('express');
const cors = require('cors');
const { Wallets, Gateway } = require('fabric-network');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;

// Helper: connect to Fabric network and return contract
async function getContract() {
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

    return { contract, gateway };
}

// ROUTE: Health check
app.get('/', (req, res) => {
    res.json({ message: 'Degree Attestation API is running' });
});

// ROUTE: Issue a new degree
app.post('/issue', async (req, res) => {
    try {
        const { degreeID, studentName, studentIDHash, degreeTitle, university, issueDate, documentHash } = req.body;

        if (!degreeID || !studentName || !degreeTitle || !university || !issueDate || !documentHash) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const { contract, gateway } = await getContract();

        const result = await contract.submitTransaction(
            'IssueDegree',
            degreeID,
            studentName,
            studentIDHash || 'N/A',
            degreeTitle,
            university,
            issueDate,
            documentHash
        );

        await gateway.disconnect();
        res.json({ success: true, data: JSON.parse(result.toString()) });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ROUTE: Verify a degree by ID
app.get('/verify/:degreeID', async (req, res) => {
    try {
        const { degreeID } = req.params;
        const { contract, gateway } = await getContract();

        const result = await contract.evaluateTransaction('VerifyDegree', degreeID);

        await gateway.disconnect();
        res.json({ success: true, data: JSON.parse(result.toString()) });

    } catch (error) {
        res.status(404).json({ success: false, error: error.message });
    }
});

// ROUTE: Revoke a degree
app.post('/revoke', async (req, res) => {
    try {
        const { degreeID, reason } = req.body;

        if (!degreeID || !reason) {
            return res.status(400).json({ error: 'degreeID and reason are required' });
        }

        const { contract, gateway } = await getContract();

        const result = await contract.submitTransaction('RevokeDegree', degreeID, reason);

        await gateway.disconnect();
        res.json({ success: true, data: JSON.parse(result.toString()) });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ROUTE: Get all degrees
app.get('/degrees', async (req, res) => {
    try {
        const { contract, gateway } = await getContract();

        const result = await contract.evaluateTransaction('GetAllDegrees');

        await gateway.disconnect();
        res.json({ success: true, data: JSON.parse(result.toString()) });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ROUTE: Get history of a degree
app.get('/history/:degreeID', async (req, res) => {
    try {
        const { degreeID } = req.params;
        const { contract, gateway } = await getContract();

        const result = await contract.evaluateTransaction('GetDegreeHistory', degreeID);

        await gateway.disconnect();
        res.json({ success: true, data: JSON.parse(result.toString()) });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Degree Attestation API running on port ${PORT}`);
});
