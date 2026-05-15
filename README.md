Blockchain Simulator Project Overview

This project is a hands on way to see how blockchains actually work under the hood. It lets you play around with different networks like Bitcoin or Ethereum and see how blocks get created and linked together. I built it using a Python backend to handle the heavy math and a React frontend to show everything in a nice dashboard. It runs on local host so set up in your own enviroments.

How the System is Built

The logic is split into two main parts. On the backend we have Python running a Flask server. This part handles the creation of blocks and the hashing process. It uses the ecdsa library to create real cryptographic keys and signatures for the wallet. Each network has its own settings for how hard it is to mine a block and what kind of hashing it uses. For example Bitcoin uses the standard SHA256 while Solana uses a different approach.

The frontend is built with React. It talks to the backend using an API script. I used Framer Motion to make the transitions smooth and Lucide React for the icons. The state of the blockchain is kept in the backend but the frontend updates itself every time you mine a block or send a transaction.

The Workflow

Using the app is pretty simple. First you pick the network you want to explore from the sidebar. You then go to the wallet section and generate a new keypair. This gives you a public address and a private key. 

Once you have a wallet you can go to the send section. When you send a transaction it doesnt go straight into the chain. Instead it sits in a pending pool called the mempool. To make it official you have to click the mine button. This starts the validation process where the computer looks for a specific hash value based on the difficulty of that network.

After mining you will see a new block appear in the explorer. Each block shows its own hash and the hash of the block before it. This is what creates the chain. If you use the tamper button to change data in an old block the hashes wont match anymore and the app will show you that the whole chain is now invalid.

How to get it running

To get the backend started you need to go into the backend folder and install the requirements using pip. Then run the app.py file. For the frontend you go into that folder and run npm install then npm start. The website will open up in your browser and you can start experimenting with the different modes and themes.

Key Features

The app includes a dedicated comparison page where you can see all three networks side by side. This view lets you compare their block times, consensus mechanisms, and even their current live statistics like total blocks and transactions. It is the best way to see the architectural differences between a protocol like Bitcoin and one like Solana.

There is a permanent sleek dark theme that uses a mix of orange and black to give it a modern feel. The font sizes have been carefully tuned to be clear and consistent across every page. You can compare how fast blocks are mined on different networks and see how the hashing changes when you type even a single letter in the hashing tool. This helps you understand why blockchains are so secure and hard to change once they are set in stone.
