// Data Storage
let currentUser = null;
let accounts = [];
let listings = [];
let chats = [];
let transactions = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initializeUser();
    setupEventListeners();
    renderMarketplace();
    renderProfile();
    renderMyBids();
    renderTransactions();
});

// Data Management
function loadData() {
    const savedAccounts = localStorage.getItem('cyberspace_accounts');
    const savedListings = localStorage.getItem('cyberspace_listings');
    const savedChats = localStorage.getItem('cyberspace_chats');
    const savedTransactions = localStorage.getItem('cyberspace_transactions');
    const savedUserId = localStorage.getItem('cyberspace_userId');
    const savedUsername = localStorage.getItem('cyberspace_username');

    accounts = savedAccounts ? JSON.parse(savedAccounts) : [];
    listings = savedListings ? JSON.parse(savedListings) : [];
    chats = savedChats ? JSON.parse(savedChats) : [];
    transactions = savedTransactions ? JSON.parse(savedTransactions) : [];

    if (savedUserId) {
        currentUser = {
            id: savedUserId,
            username: savedUsername || `User_${savedUserId}`
        };
        document.getElementById('user-id-display').textContent = currentUser.id;
        document.getElementById('profile-username').textContent = currentUser.username;
    }
}

function saveData() {
    localStorage.setItem('cyberspace_accounts', JSON.stringify(accounts));
    localStorage.setItem('cyberspace_listings', JSON.stringify(listings));
    localStorage.setItem('cyberspace_chats', JSON.stringify(chats));
    localStorage.setItem('cyberspace_transactions', JSON.stringify(transactions));
    if (currentUser) {
        localStorage.setItem('cyberspace_userId', currentUser.id);
        localStorage.setItem('cyberspace_username', currentUser.username);
    }
}

function initializeUser() {
    if (!currentUser) {
        const userId = Date.now().toString();
        currentUser = {
            id: userId,
            username: `User_${userId.substring(10)}`
        };
        document.getElementById('user-id-display').textContent = currentUser.id.substring(10);
        document.getElementById('profile-username').textContent = currentUser.username;
        saveData();
    }
}

// Event Listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const page = e.target.dataset.page;
            switchPage(page);
        });
    });

    // Category Filter
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            renderMarketplace();
        });
    });

    // Search
    document.getElementById('search-input').addEventListener('input', renderMarketplace);

    // Add Account Form
    document.getElementById('add-account-form').addEventListener('submit', (e) => {
        e.preventDefault();
        addAccount();
    });

    // Change Username
    document.getElementById('change-username-btn').addEventListener('click', () => {
        document.getElementById('username-modal').classList.add('active');
        document.getElementById('username-input').value = currentUser.username;
    });

    document.getElementById('save-username-btn').addEventListener('click', () => {
        const newUsername = document.getElementById('username-input').value.trim();
        if (newUsername) {
            currentUser.username = newUsername;
            document.getElementById('profile-username').textContent = currentUser.username;
            saveData();
            closeModal('username-modal');
        }
    });

    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            switchTab(tab);
        });
    });

    // Modal Close
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal) {
                modal.classList.remove('active');
            }
        });
    });

    // Chat Send
    document.getElementById('send-message-btn').addEventListener('click', sendMessage);
    document.getElementById('chat-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
}

// Navigation
function switchPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    
    document.getElementById(`${page}-page`).classList.add('active');
    document.querySelector(`[data-page="${page}"]`).classList.add('active');

    if (page === 'marketplace') renderMarketplace();
    if (page === 'profile') renderProfile();
    if (page === 'my-bids') renderMyBids();
    if (page === 'transactions') renderTransactions();
}

function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(`${tab}-tab`).classList.add('active');
}

// Account Management
function addAccount() {
    const platformName = document.getElementById('platform-name').value.trim();
    const category = document.getElementById('account-category').value;
    const username = document.getElementById('account-username').value.trim();
    const description = document.getElementById('account-description').value.trim();

    if (!platformName || !category || !username) {
        alert('Please fill in all required fields');
        return;
    }

    const account = {
        id: Date.now().toString(),
        userId: currentUser.id,
        platformName,
        category,
        username,
        description,
        createdAt: new Date().toISOString()
    };

    accounts.push(account);
    saveData();
    document.getElementById('add-account-form').reset();
    renderProfile();
    alert('Account added successfully!');
}

function deleteAccount(accountId) {
    if (confirm('Are you sure you want to delete this account?')) {
        accounts = accounts.filter(a => a.id !== accountId);
        listings = listings.filter(l => l.accountId !== accountId);
        saveData();
        renderProfile();
        renderMarketplace();
        renderMyBids();
    }
}

function listAccountForSale(accountId, price) {
    const account = accounts.find(a => a.id === accountId);
    if (!account) return;

    const existingListing = listings.find(l => l.accountId === accountId && l.status === 'active');
    if (existingListing) {
        alert('This account is already listed for sale');
        return;
    }

    const listing = {
        id: Date.now().toString(),
        accountId,
        sellerId: currentUser.id,
        sellerUsername: currentUser.username,
        price: parseFloat(price),
        status: 'active',
        createdAt: new Date().toISOString()
    };

    listings.push(listing);
    saveData();
    renderProfile();
    renderMarketplace();
    renderMyBids();
    alert('Account listed for sale!');
}

// Marketplace
function renderMarketplace() {
    const container = document.getElementById('account-listings');
    const activeCategory = document.querySelector('.category-btn.active').dataset.category;
    const searchTerm = document.getElementById('search-input').value.toLowerCase();

    let filteredListings = listings.filter(l => l.status === 'active');

    // Filter by category
    if (activeCategory !== 'all') {
        filteredListings = filteredListings.filter(l => {
            const account = accounts.find(a => a.id === l.accountId);
            return account && account.category === activeCategory;
        });
    }

    // Filter by search
    if (searchTerm) {
        filteredListings = filteredListings.filter(l => {
            const account = accounts.find(a => a.id === l.accountId);
            return account && (
                account.platformName.toLowerCase().includes(searchTerm) ||
                account.username.toLowerCase().includes(searchTerm) ||
                account.description.toLowerCase().includes(searchTerm)
            );
        });
    }

    if (filteredListings.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>No accounts found</h3><p>Be the first to list an account!</p></div>';
        return;
    }

    container.innerHTML = filteredListings.map(listing => {
        const account = accounts.find(a => a.id === listing.accountId);
        if (!account) return '';

        const categoryLabels = {
            'social-media': 'Social Media',
            'games': 'Games',
            'other': 'Other Platforms'
        };

        return `
            <div class="account-card" onclick="openAccountModal('${listing.id}')">
                <div class="account-card-header">
                    <div class="account-platform">${account.platformName}</div>
                    <div class="account-category">${categoryLabels[account.category] || account.category}</div>
                </div>
                <div class="account-username">@${account.username}</div>
                <div class="account-description">${account.description || 'No description'}</div>
                <div class="account-price">$${listing.price.toFixed(2)}</div>
                <div class="account-seller">Seller: ${listing.sellerUsername}</div>
            </div>
        `;
    }).join('');
}

function openAccountModal(listingId) {
    const listing = listings.find(l => l.id === listingId);
    if (!listing) return;

    const account = accounts.find(a => a.id === listing.accountId);
    if (!account) return;

    const isOwner = listing.sellerId === currentUser.id;
    const existingBid = transactions.find(t => 
        t.listingId === listingId && 
        t.buyerId === currentUser.id && 
        (t.status === 'pending' || t.status === 'active')
    );

    const categoryLabels = {
        'social-media': 'Social Media',
        'games': 'Games',
        'other': 'Other Platforms'
    };

    let actionButtons = '';
    if (isOwner) {
        actionButtons = '<p style="color: var(--text-secondary);">This is your listing</p>';
    } else if (existingBid) {
        actionButtons = `
            <button class="btn-primary" onclick="openChat('${existingBid.id}')">Open Chat</button>
        `;
    } else {
        actionButtons = `
            <button class="btn-primary" onclick="placeBid('${listingId}')">Place Bid / Buy Now</button>
        `;
    }

    document.getElementById('modal-body').innerHTML = `
        <h2>${account.platformName}</h2>
        <div class="account-category" style="display: inline-block; margin: 0.5rem 0;">${categoryLabels[account.category] || account.category}</div>
        <p><strong>Username:</strong> ${account.username}</p>
        <p><strong>Description:</strong> ${account.description || 'No description'}</p>
        <div class="account-price" style="margin: 1.5rem 0;">$${listing.price.toFixed(2)}</div>
        <p><strong>Seller:</strong> ${listing.sellerUsername}</p>
        ${actionButtons}
    `;

    document.getElementById('account-modal').classList.add('active');
}

function placeBid(listingId) {
    const listing = listings.find(l => l.id === listingId);
    if (!listing) return;

    if (listing.sellerId === currentUser.id) {
        alert('You cannot bid on your own listing');
        return;
    }

    // Create transaction
    const transaction = {
        id: Date.now().toString(),
        listingId,
        accountId: listing.accountId,
        sellerId: listing.sellerId,
        buyerId: currentUser.id,
        buyerUsername: currentUser.username,
        price: listing.price,
        commission: listing.price * 0.005, // 0.5% commission
        status: 'pending',
        createdAt: new Date().toISOString()
    };

    transactions.push(transaction);
    
    // Create chat
    const chat = {
        id: transaction.id,
        transactionId: transaction.id,
        sellerId: listing.sellerId,
        buyerId: currentUser.id,
        messages: [{
            id: Date.now().toString(),
            senderId: 'system',
            text: `Transaction started. Buyer: ${currentUser.username}, Seller: ${listing.sellerUsername}`,
            timestamp: new Date().toISOString()
        }]
    };

    chats.push(chat);
    saveData();
    
    closeModal('account-modal');
    openChat(transaction.id);
    renderMyBids();
    renderTransactions();
}

// Chat System
function openChat(transactionId) {
    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    const chat = chats.find(c => c.transactionId === transactionId);
    if (!chat) return;

    const listing = listings.find(l => l.id === transaction.listingId);
    const account = accounts.find(a => a.id === transaction.accountId);
    
    if (!listing || !account) return;

    // Determine other party
    const otherParty = transaction.sellerId === currentUser.id 
        ? transaction.buyerUsername 
        : listing.sellerUsername;

    document.getElementById('chat-title').textContent = `Chat: ${account.platformName} - ${otherParty}`;
    document.getElementById('chat-messages').dataset.transactionId = transactionId;

    renderChatMessages(transactionId);
    renderTransactionActions(transaction);

    document.getElementById('chat-modal').classList.add('active');
}

function renderChatMessages(transactionId) {
    const chat = chats.find(c => c.transactionId === transactionId);
    if (!chat) return;

    const container = document.getElementById('chat-messages');
    container.innerHTML = chat.messages.map(msg => {
        const isSent = msg.senderId === currentUser.id;
        const isSystem = msg.senderId === 'system';
        const time = new Date(msg.timestamp).toLocaleTimeString();

        if (isSystem) {
            return `<div class="message" style="align-self: center; background: rgba(255, 170, 0, 0.2); border-color: var(--warning); text-align: center; max-width: 90%;">
                <div>${msg.text}</div>
                <div class="message-time">${time}</div>
            </div>`;
        }

        return `
            <div class="message ${isSent ? 'sent' : 'received'}">
                <div>${msg.text}</div>
                <div class="message-time">${time}</div>
            </div>
        `;
    }).join('');

    container.scrollTop = container.scrollHeight;
}

function sendMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;

    const transactionId = document.getElementById('chat-messages').dataset.transactionId;
    if (!transactionId) return;

    const chat = chats.find(c => c.transactionId === transactionId);
    if (!chat) return;

    const newMessage = {
        id: Date.now().toString(),
        senderId: currentUser.id,
        text: message,
        timestamp: new Date().toISOString()
    };

    chat.messages.push(newMessage);
    saveData();
    renderChatMessages(transactionId);
    input.value = '';
}

function renderTransactionActions(transaction) {
    const container = document.getElementById('transaction-actions');
    const isSeller = transaction.sellerId === currentUser.id;
    const isBuyer = transaction.buyerId === currentUser.id;

    let actions = '';

    if (transaction.status === 'pending') {
        if (isSeller) {
            actions = `
                <p style="color: var(--text-secondary); margin-bottom: 0.5rem;">
                    Waiting for buyer to send payment. Once payment is received, send account details.
                </p>
                <button class="btn-primary" onclick="markPaymentReceived('${transaction.id}')">Mark Payment Received</button>
            `;
        } else if (isBuyer) {
            actions = `
                <p style="color: var(--text-secondary); margin-bottom: 0.5rem;">
                    Send payment to seller. Amount: $${transaction.price.toFixed(2)}
                </p>
                <button class="btn-primary" onclick="markPaymentSent('${transaction.id}')">Mark Payment Sent</button>
            `;
        }
    } else if (transaction.status === 'active') {
        if (isSeller) {
            actions = `
                <p style="color: var(--warning); margin-bottom: 0.5rem;">
                    Payment received. Please send account details to buyer.
                </p>
                <button class="btn-primary" onclick="markAccountSent('${transaction.id}')">Mark Account Details Sent</button>
            `;
        } else if (isBuyer) {
            actions = `
                <p style="color: var(--warning); margin-bottom: 0.5rem;">
                    Payment sent. Waiting for seller to provide account details.
                </p>
            `;
        }
    } else if (transaction.status === 'awaiting_confirmation') {
        if (isBuyer) {
            actions = `
                <p style="color: var(--warning); margin-bottom: 0.5rem;">
                    Account details received. Please confirm you received the account.
                </p>
                <button class="btn-primary" onclick="confirmAccountReceived('${transaction.id}')">Confirm Account Received</button>
                <button class="btn-danger" onclick="cancelTransaction('${transaction.id}')" style="margin-top: 0.5rem;">Cancel Transaction</button>
            `;
        } else if (isSeller) {
            actions = `
                <p style="color: var(--warning); margin-bottom: 0.5rem;">
                    Account details sent. Waiting for buyer confirmation.
                </p>
            `;
        }
    } else if (transaction.status === 'completed') {
        actions = `
            <p style="color: var(--success); margin-bottom: 0.5rem;">
                Transaction completed! Commission (0.5%): $${transaction.commission.toFixed(2)}
            </p>
        `;
    } else if (transaction.status === 'cancelled') {
        actions = `
            <p style="color: var(--danger); margin-bottom: 0.5rem;">
                Transaction cancelled.
            </p>
        `;
    }

    container.innerHTML = actions || '<p style="color: var(--text-secondary);">No actions available</p>';
}

// Transaction Flow
function markPaymentSent(transactionId) {
    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    transaction.status = 'active';
    transaction.paymentSentAt = new Date().toISOString();

    const chat = chats.find(c => c.transactionId === transactionId);
    if (chat) {
        chat.messages.push({
            id: Date.now().toString(),
            senderId: 'system',
            text: `${currentUser.username} marked payment as sent. Waiting for seller to send account details.`,
            timestamp: new Date().toISOString()
        });
    }

    saveData();
    renderTransactionActions(transaction);
    renderChatMessages(transactionId);
    renderTransactions();
}

function markPaymentReceived(transactionId) {
    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    transaction.status = 'active';
    transaction.paymentReceivedAt = new Date().toISOString();

    const chat = chats.find(c => c.transactionId === transactionId);
    if (chat) {
        chat.messages.push({
            id: Date.now().toString(),
            senderId: 'system',
            text: `${currentUser.username} confirmed payment received. Please send account details.`,
            timestamp: new Date().toISOString()
        });
    }

    saveData();
    renderTransactionActions(transaction);
    renderChatMessages(transactionId);
    renderTransactions();
}

function markAccountSent(transactionId) {
    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    transaction.status = 'awaiting_confirmation';
    transaction.accountSentAt = new Date().toISOString();

    const chat = chats.find(c => c.transactionId === transactionId);
    if (chat) {
        chat.messages.push({
            id: Date.now().toString(),
            senderId: 'system',
            text: `${currentUser.username} sent account details. Please confirm receipt.`,
            timestamp: new Date().toISOString()
        });
    }

    saveData();
    renderTransactionActions(transaction);
    renderChatMessages(transactionId);
    renderTransactions();
}

function confirmAccountReceived(transactionId) {
    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    transaction.status = 'completed';
    transaction.completedAt = new Date().toISOString();
    transaction.sellerPayout = transaction.price - transaction.commission;

    // Update listing status
    const listing = listings.find(l => l.id === transaction.listingId);
    if (listing) {
        listing.status = 'sold';
    }

    const chat = chats.find(c => c.transactionId === transactionId);
    if (chat) {
        chat.messages.push({
            id: Date.now().toString(),
            senderId: 'system',
            text: `Transaction completed! Seller received $${transaction.sellerPayout.toFixed(2)} (after 0.5% commission: $${transaction.commission.toFixed(2)})`,
            timestamp: new Date().toISOString()
        });
    }

    saveData();
    renderTransactionActions(transaction);
    renderChatMessages(transactionId);
    renderTransactions();
    renderMarketplace();
    renderMyBids();
    alert('Transaction completed! Seller has been paid.');
}

function cancelTransaction(transactionId) {
    if (!confirm('Are you sure you want to cancel this transaction?')) return;

    const transaction = transactions.find(t => t.id === transactionId);
    if (!transaction) return;

    transaction.status = 'cancelled';
    transaction.cancelledAt = new Date().toISOString();

    const listing = listings.find(l => l.id === transaction.listingId);
    if (listing && listing.status !== 'sold') {
        listing.status = 'active';
    }

    const chat = chats.find(c => c.transactionId === transactionId);
    if (chat) {
        chat.messages.push({
            id: Date.now().toString(),
            senderId: 'system',
            text: `Transaction cancelled by ${currentUser.username}`,
            timestamp: new Date().toISOString()
        });
    }

    saveData();
    renderTransactionActions(transaction);
    renderChatMessages(transactionId);
    renderTransactions();
    renderMarketplace();
    renderMyBids();
}

// Profile Rendering
function renderProfile() {
    const myAccounts = accounts.filter(a => a.userId === currentUser.id);
    const container = document.getElementById('my-accounts-list');

    if (myAccounts.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>No accounts yet</h3><p>Add your first account above!</p></div>';
        return;
    }

    const categoryLabels = {
        'social-media': 'Social Media',
        'games': 'Games',
        'other': 'Other Platforms'
    };

    container.innerHTML = myAccounts.map(account => {
        const listing = listings.find(l => l.accountId === account.id && l.status === 'active');
        const isListed = !!listing;

        return `
            <div class="account-item">
                <div class="account-item-info">
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div>
                            <strong>${account.platformName}</strong>
                            <span class="account-category" style="margin-left: 0.5rem;">${categoryLabels[account.category] || account.category}</span>
                        </div>
                    </div>
                    <div style="color: var(--text-secondary); margin-top: 0.5rem;">
                        @${account.username} ${isListed ? '<span style="color: var(--success);">(Listed: $' + listing.price.toFixed(2) + ')</span>' : ''}
                    </div>
                    <div style="color: var(--text-secondary); font-size: 0.9rem; margin-top: 0.25rem;">
                        ${account.description || 'No description'}
                    </div>
                </div>
                <div class="account-item-actions">
                    ${!isListed ? `
                        <input type="number" id="price-${account.id}" placeholder="Price" style="width: 100px; padding: 0.5rem; background: var(--bg-dark); border: 1px solid var(--border-color); border-radius: 6px; color: var(--text-primary);">
                        <button class="btn-primary" onclick="listAccountForSale('${account.id}', document.getElementById('price-${account.id}').value)">List for Sale</button>
                    ` : `
                        <button class="btn-secondary" onclick="removeListing('${listing.id}')">Remove Listing</button>
                    `}
                    <button class="btn-danger" onclick="deleteAccount('${account.id}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function removeListing(listingId) {
    if (confirm('Remove this listing from marketplace?')) {
        const listing = listings.find(l => l.id === listingId);
        if (listing) {
            listing.status = 'removed';
            saveData();
            renderProfile();
            renderMarketplace();
            renderMyBids();
        }
    }
}

// My Bids Rendering
function renderMyBids() {
    const myListings = listings.filter(l => 
        l.sellerId === currentUser.id && 
        (l.status === 'active' || l.status === 'sold')
    );
    const myBids = transactions.filter(t => 
        t.buyerId === currentUser.id && 
        t.status !== 'cancelled'
    );

    // My Listings
    const listingsContainer = document.getElementById('my-listings');
    if (myListings.length === 0) {
        listingsContainer.innerHTML = '<div class="empty-state"><h3>No listings</h3><p>List accounts from your profile page!</p></div>';
    } else {
        listingsContainer.innerHTML = myListings.map(listing => {
            const account = accounts.find(a => a.id === listing.accountId);
            if (!account) return '';

            const activeTransaction = transactions.find(t => 
                t.listingId === listing.id && 
                (t.status === 'pending' || t.status === 'active' || t.status === 'awaiting_confirmation')
            );

            return `
                <div class="account-card">
                    <div class="account-card-header">
                        <div class="account-platform">${account.platformName}</div>
                        <div class="account-category">${listing.status === 'sold' ? 'SOLD' : 'ACTIVE'}</div>
                    </div>
                    <div class="account-username">@${account.username}</div>
                    <div class="account-price">$${listing.price.toFixed(2)}</div>
                    ${activeTransaction ? `
                        <button class="btn-primary" onclick="openChat('${activeTransaction.id}')" style="margin-top: 1rem; width: 100%;">Open Chat with Buyer</button>
                    ` : ''}
                </div>
            `;
        }).join('');
    }

    // My Bids
    const bidsContainer = document.getElementById('my-bids-list');
    if (myBids.length === 0) {
        bidsContainer.innerHTML = '<div class="empty-state"><h3>No bids</h3><p>Browse the marketplace to find accounts to bid on!</p></div>';
    } else {
        bidsContainer.innerHTML = myBids.map(transaction => {
            const account = accounts.find(a => a.id === transaction.accountId);
            if (!account) return '';

            const statusLabels = {
                'pending': 'Pending',
                'active': 'Active',
                'awaiting_confirmation': 'Awaiting Confirmation',
                'completed': 'Completed',
                'cancelled': 'Cancelled'
            };

            return `
                <div class="account-card">
                    <div class="account-card-header">
                        <div class="account-platform">${account.platformName}</div>
                        <div class="account-category">${statusLabels[transaction.status] || transaction.status}</div>
                    </div>
                    <div class="account-username">@${account.username}</div>
                    <div class="account-price">$${transaction.price.toFixed(2)}</div>
                    <div class="account-seller">Seller: ${transaction.sellerId === currentUser.id ? 'You' : 'Other'}</div>
                    <button class="btn-primary" onclick="openChat('${transaction.id}')" style="margin-top: 1rem; width: 100%;">Open Chat</button>
                </div>
            `;
        }).join('');
    }
}

// Transactions Rendering
function renderTransactions() {
    const myTransactions = transactions.filter(t => 
        t.sellerId === currentUser.id || t.buyerId === currentUser.id
    ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const container = document.getElementById('transactions-list');

    if (myTransactions.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>No transactions</h3><p>Your transaction history will appear here</p></div>';
        return;
    }

    container.innerHTML = myTransactions.map(transaction => {
        const account = accounts.find(a => a.id === transaction.accountId);
        if (!account) return '';

        const isSeller = transaction.sellerId === currentUser.id;
        const role = isSeller ? 'Seller' : 'Buyer';
        const otherParty = isSeller ? transaction.buyerUsername : 'Seller';

        const statusLabels = {
            'pending': { text: 'Pending', class: 'pending' },
            'active': { text: 'Active', class: 'pending' },
            'awaiting_confirmation': { text: 'Awaiting Confirmation', class: 'pending' },
            'completed': { text: 'Completed', class: 'completed' },
            'cancelled': { text: 'Cancelled', class: 'cancelled' }
        };

        const status = statusLabels[transaction.status] || { text: transaction.status, class: 'pending' };

        return `
            <div class="transaction-item">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <div>
                        <h3>${account.platformName}</h3>
                        <p style="color: var(--text-secondary);">@${account.username}</p>
                        <p style="margin-top: 0.5rem;"><strong>Role:</strong> ${role} | <strong>Other Party:</strong> ${otherParty}</p>
                        <p><strong>Amount:</strong> $${transaction.price.toFixed(2)}</p>
                        ${transaction.status === 'completed' ? `<p><strong>Commission:</strong> $${transaction.commission.toFixed(2)}</p>` : ''}
                        ${transaction.status === 'completed' && isSeller ? `<p><strong>Payout:</strong> $${transaction.sellerPayout.toFixed(2)}</p>` : ''}
                    </div>
                    <div>
                        <span class="transaction-status ${status.class}">${status.text}</span>
                    </div>
                </div>
                ${transaction.status !== 'completed' && transaction.status !== 'cancelled' ? `
                    <button class="btn-primary" onclick="openChat('${transaction.id}')" style="margin-top: 1rem;">Open Chat</button>
                ` : ''}
            </div>
        `;
    }).join('');
}

// Utility
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Make functions globally accessible
window.openAccountModal = openAccountModal;
window.placeBid = placeBid;
window.openChat = openChat;
window.listAccountForSale = listAccountForSale;
window.deleteAccount = deleteAccount;
window.removeListing = removeListing;
window.markPaymentSent = markPaymentSent;
window.markPaymentReceived = markPaymentReceived;
window.markAccountSent = markAccountSent;
window.confirmAccountReceived = confirmAccountReceived;
window.cancelTransaction = cancelTransaction;

