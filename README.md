# Degree Attestation System (Blockchain-based)

A decentralized degree verification system built on Hyperledger Fabric, deployed on AWS.

## Architecture
- **Blockchain:** Hyperledger Fabric (2 orgs, 1 channel) on AWS EC2
- **Smart Contract:** JavaScript chaincode (Issue/Verify/Revoke/History)
- **Backend API:** Node.js + Express (REST API)
- **AI Agent:** Python Flask chatbot (natural language verification)
- **Frontend:** HTML/CSS/JS hosted on AWS S3

## Components
- `fabric-samples/degree-chaincode/` — Smart contract (chaincode)
- `application/` — Node.js REST API (server.js) + SDK scripts
- `ai-agent/` — Python AI chatbot
- `frontend/` — Web interface

## Tech Stack
Hyperledger Fabric · AWS EC2 · AWS S3 · Node.js · Python · Docker

