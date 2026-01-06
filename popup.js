// DOM Elements
const urlInput = document.getElementById('urlInput');
const extractBtn = document.getElementById('extractBtn');
const clearBtn = document.getElementById('clearBtn');
const thumbnailSection = document.getElementById('thumbnailSection');
const thumbnailContainer = document.getElementById('thumbnailContainer');
const historySection = document.getElementById('historySection');
const historyList = document.getElementById('historyList');
const statusMessage = document.getElementById('statusMessage');

// YouTube thumbnail quality options
const thumbnailQualities = [
    { quality: 'Max Resolution', suffix: 'maxresdefault', width: 1280, height: 720 },
    { quality: 'HD (High)', suffix: 'hqdefault', width: 480, height: 360 },
    { quality: 'Medium', suffix: 'mqdefault', width: 320, height: 180 },
    { quality: 'Standard', suffix: 'sddefault', width: 640, height: 480 },
    { quality: 'Low', suffix: 'default', width: 120, height: 90 }
];

// Download history
let downloadHistory = [];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    // Load history from storage
    chrome.storage.local.get(['thumbnailHistory'], function(result) {
        downloadHistory = result.thumbnailHistory || [];
        
        // Show history if exists
        if (downloadHistory.length > 0) {
            historySection.classList.add('active');
            renderHistory();
        }
    });

    // // Add example URL on click for demo purposes
    // urlInput.addEventListener('click', function() {
    //     if (this.value === '') {
    //         this.value = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    //     }
    // });

    // Extract button click handler
    extractBtn.addEventListener('click', extractThumbnails);

    // Clear button click handler
    clearBtn.addEventListener('click', clearAll);

    // Enter key handler
    urlInput.addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
            extractThumbnails();
        }
    });

    // Animate elements on load
    animateElements();
});

// Function to extract video ID from YouTube URL
function extractVideoId(url) {
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : null;
}

// Function to show status message
function showStatus(message, type) {
    statusMessage.innerHTML = message;
    statusMessage.className = `status-message status-${type}`;
    statusMessage.style.display = 'block';

    // Auto hide after 5 seconds for success messages
    if (type === 'success') {
        setTimeout(() => {
            statusMessage.style.display = 'none';
        }, 5000);
    }
}

// Function to extract thumbnails
function extractThumbnails() {
    const url = urlInput.value.trim();
    
    if (!url) {
        showStatus('Please enter a YouTube video URL', 'error');
        urlInput.focus();
        return;
    }

    const videoId = extractVideoId(url);
    
    if (!videoId) {
        showStatus('Invalid YouTube URL. Please check and try again.', 'error');
        return;
    }

    // Show loading status
    showStatus('<span class="loading-spinner"></span>Extracting thumbnails...', 'loading');

    // Clear previous thumbnails
    thumbnailContainer.innerHTML = '';

    // Generate thumbnail items with animation delay
    thumbnailQualities.forEach((quality, index) => {
        const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/${quality.suffix}.jpg`;
        
        // Create thumbnail element
        const thumbnailItem = document.createElement('div');
        thumbnailItem.className = 'thumbnail-item';
        thumbnailItem.style.animationDelay = `${index * 0.1}s`;
        
        thumbnailItem.innerHTML = `
            <img src="${thumbnailUrl}" alt="YouTube Thumbnail" class="thumbnail-img" onerror="this.src='https://via.placeholder.com/300x150/282828/FFFFFF?text=Thumbnail+Not+Available'">
            <div class="thumbnail-info">
                <div class="thumbnail-quality">${quality.quality}</div>
                <div class="thumbnail-dimensions">${quality.width} × ${quality.height}</div>
                <button class="download-btn" data-url="${thumbnailUrl}" data-quality="${quality.quality}">
                    <i class="fas fa-download"></i>
                    Download
                </button>
            </div>
        `;
        
        thumbnailContainer.appendChild(thumbnailItem);
    });

    // Add download event listeners to buttons
    setTimeout(() => {
        document.querySelectorAll('.download-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const thumbnailUrl = this.getAttribute('data-url');
                const quality = this.getAttribute('data-quality');
                downloadThumbnail(thumbnailUrl, videoId, quality);
            });
        });

        // Show thumbnail section with animation
        thumbnailSection.classList.add('active');
        
        // Show success message
        showStatus('Thumbnails extracted successfully! Click any download button to save.', 'success');
        
        // Scroll to thumbnails
        thumbnailSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 500);
}

// Function to download thumbnail
function downloadThumbnail(url, videoId, quality) {
    // Use Chrome downloads API for actual download
    const filename = `youtube-thumbnail-${videoId}-${quality.replace(/\s+/g, '-').toLowerCase()}.jpg`;
    
    chrome.downloads.download({
        url: url,
        filename: filename,
        saveAs: false
    }, function(downloadId) {
        if (chrome.runtime.lastError) {
            showStatus(`Download failed: ${chrome.runtime.lastError.message}`, 'error');
        } else {
            showStatus(`"${quality}" thumbnail downloaded successfully!`, 'success');
            // Add to history
            addToHistory(videoId, quality, url);
        }
    });
}

// Function to add download to history
function addToHistory(videoId, quality, thumbnailUrl) {
    const historyItem = {
        id: Date.now(),
        videoId: videoId,
        quality: quality,
        thumbnailUrl: thumbnailUrl,
        date: new Date().toLocaleString()
    };

    // Add to beginning of history array
    downloadHistory.unshift(historyItem);
    
    // Keep only last 10 items
    if (downloadHistory.length > 10) {
        downloadHistory = downloadHistory.slice(0, 10);
    }

    // Save to storage
    chrome.storage.local.set({ thumbnailHistory: downloadHistory });

    // Show history section if hidden
    if (!historySection.classList.contains('active')) {
        historySection.classList.add('active');
    }

    // Render history
    renderHistory();
}

// Function to render history
function renderHistory() {
    historyList.innerHTML = '';

    if (downloadHistory.length === 0) {
        historyList.innerHTML = '<div class="history-item">No download history yet</div>';
        return;
    }

    downloadHistory.forEach((item, index) => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.style.animationDelay = `${index * 0.05}s`;
        
        historyItem.innerHTML = `
            <img src="${item.thumbnailUrl}" alt="Thumbnail" class="history-thumbnail" onerror="this.src='https://via.placeholder.com/60x40/282828/FFFFFF?text=Thumbnail'">
            <div class="history-info">
                <div class="history-title">${item.quality} - ${item.videoId}</div>
                <div class="history-date">${item.date}</div>
            </div>
            <button class="history-action" data-id="${item.id}" title="Remove from history">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        historyList.appendChild(historyItem);
    });

    // Add event listeners to remove buttons
    document.querySelectorAll('.history-action').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            removeFromHistory(id);
        });
    });
}

// Function to remove item from history
function removeFromHistory(id) {
    downloadHistory = downloadHistory.filter(item => item.id !== id);
    chrome.storage.local.set({ thumbnailHistory: downloadHistory });
    renderHistory();
    
    // Hide history section if empty
    if (downloadHistory.length === 0) {
        historySection.classList.remove('active');
    }
}

// Function to clear all
function clearAll() {
    // Clear input
    urlInput.value = '';
    
    // Clear thumbnails
    thumbnailContainer.innerHTML = '';
    thumbnailSection.classList.remove('active');
    
    // Clear status message
    statusMessage.style.display = 'none';
    
    // Focus on input
    urlInput.focus();
    
    // Show confirmation
    showStatus('All cleared. Enter a new YouTube URL to extract thumbnails.', 'success');
}

// Function to animate elements on load
function animateElements() {
    // Add animation to buttons
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach((btn, index) => {
        btn.style.animationDelay = `${0.5 + index * 0.1}s`;
        btn.style.opacity = '0';
        btn.style.animation = 'popIn 0.5s ease-out forwards';
    });

    // Add slight animation to input
    urlInput.style.transform = 'translateY(10px)';
    urlInput.style.opacity = '0';
    setTimeout(() => {
        urlInput.style.transition = 'all 0.5s ease-out';
        urlInput.style.transform = 'translateY(0)';
        urlInput.style.opacity = '1';
    }, 300);
}