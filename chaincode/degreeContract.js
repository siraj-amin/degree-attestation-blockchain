'use strict';

const { Contract } = require('fabric-contract-api');

class DegreeContract extends Contract {

    async InitLedger(ctx) {
        console.info('Degree Attestation Ledger Initialized');
        return;
    }

    async IssueDegree(ctx, degreeID, studentName, studentIDHash, degreeTitle, university, issueDate, documentHash) {
        const exists = await this.DegreeExists(ctx, degreeID);
        if (exists) {
            throw new Error(`Degree with ID ${degreeID} already exists`);
        }

        const degree = {
            degreeID,
            studentName,
            studentIDHash,
            degreeTitle,
            university,
            issueDate,
            documentHash,
            status: 'active',
            docType: 'degree'
        };

        await ctx.stub.putState(degreeID, Buffer.from(JSON.stringify(degree)));
        return JSON.stringify(degree);
    }

    async VerifyDegree(ctx, degreeID) {
        const degreeJSON = await ctx.stub.getState(degreeID);
        if (!degreeJSON || degreeJSON.length === 0) {
            throw new Error(`Degree with ID ${degreeID} does not exist`);
        }
        return degreeJSON.toString();
    }

    async RevokeDegree(ctx, degreeID, reason) {
        const exists = await this.DegreeExists(ctx, degreeID);
        if (!exists) {
            throw new Error(`Degree with ID ${degreeID} does not exist`);
        }

        const degreeString = await this.VerifyDegree(ctx, degreeID);
        const degree = JSON.parse(degreeString);
        degree.status = 'revoked';
        degree.revocationReason = reason;

        await ctx.stub.putState(degreeID, Buffer.from(JSON.stringify(degree)));
        return JSON.stringify(degree);
    }

    async DegreeExists(ctx, degreeID) {
        const degreeJSON = await ctx.stub.getState(degreeID);
        return degreeJSON && degreeJSON.length > 0;
    }

    async GetAllDegrees(ctx) {
        const allResults = [];
        const iterator = await ctx.stub.getStateByRange('', '');
        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
            let record;
            try {
                record = JSON.parse(strValue);
            } catch (err) {
                record = strValue;
            }
            allResults.push(record);
            result = await iterator.next();
        }
        return JSON.stringify(allResults);
    }

    async GetDegreeHistory(ctx, degreeID) {
        const iterator = await ctx.stub.getHistoryForKey(degreeID);
        const history = [];
        let result = await iterator.next();
        while (!result.done) {
            const record = {
                txId: result.value.txId,
                timestamp: result.value.timestamp,
                isDelete: result.value.isDelete,
                value: result.value.value.length > 0
                    ? JSON.parse(result.value.value.toString('utf8'))
                    : null
            };
            history.push(record);
            result = await iterator.next();
        }
        return JSON.stringify(history);
    }
}

module.exports = DegreeContract;
