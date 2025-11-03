class MusicPlayer {
    constructor() {
        this.audio = document.getElementById('audioPlayer');
        this.playlist = [];
        this.currentTrackIndex = 0;
        this.isPlaying = false;
        this.isShuffled = false;
        this.volume = 0.5;
        
        this.initializeElements();
        this.bindEvents();
        this.loadPlaylist();
    }

    initializeElements() {
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.shuffleBtn = document.getElementById('shuffleBtn');
        this.volumeSlider = document.getElementById('volumeSlider');
        this.progressBar = document.getElementById('progressBar');
        this.currentTimeEl = document.getElementById('currentTime');
        this.totalTimeEl = document.getElementById('totalTime');
        this.currentSongTitle = document.getElementById('currentSongTitle');
        this.currentSongArtist = document.getElementById('currentSongArtist');
        this.playlistEl = document.getElementById('playlist');
        this.albumCover = document.getElementById('albumCover');
    }

    bindEvents() {
        // Botones de control
        this.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        this.prevBtn.addEventListener('click', () => this.previousTrack());
        this.nextBtn.addEventListener('click', () => this.nextTrack());
        this.shuffleBtn.addEventListener('click', () => this.toggleShuffle());
        
        // Control de volumen
        this.volumeSlider.addEventListener('input', (e) => this.setVolume(e.target.value / 100));
        
        // Control de progreso
        this.progressBar.addEventListener('click', (e) => this.seekTo(e));
        
        // Eventos del audio
        this.audio.addEventListener('loadedmetadata', () => this.updateDuration());
        this.audio.addEventListener('timeupdate', () => this.updateProgress());
        this.audio.addEventListener('ended', () => this.nextTrack());
        this.audio.addEventListener('play', () => this.onPlay());
        this.audio.addEventListener('pause', () => this.onPause());
        
        // Eventos de teclado
        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
    }

    async loadPlaylist() {
        try {
            const response = await fetch('/Music/GetMusicFiles');
            this.playlist = await response.json();
            this.renderPlaylist();
            
            if (this.playlist.length > 0) {
                this.loadTrack(0);
            }
        } catch (error) {
            console.error('Error cargando la lista de reproducción:', error);
            this.showMessage('Error cargando la música', 'error');
        }
    }

    renderPlaylist() {
        this.playlistEl.innerHTML = '';
        
        if (this.playlist.length === 0) {
            this.playlistEl.innerHTML = `
                <div class="list-group-item text-center text-muted">
                    <i class="fas fa-music fa-2x mb-2"></i>
                    <p>No hay canciones disponibles</p>
                    <small>Agrega archivos de música a la carpeta wwwroot/music</small>
                </div>
            `;
            return;
        }

        this.playlist.forEach((track, index) => {
            const listItem = document.createElement('div');
            listItem.className = 'list-group-item';
            listItem.innerHTML = `
                <div class="song-info">
                    <div class="song-title">${track.name}</div>
                    <div class="song-duration">${this.formatTime(track.duration)}</div>
                </div>
            `;
            
            listItem.addEventListener('click', () => this.loadTrack(index));
            this.playlistEl.appendChild(listItem);
        });
    }

    loadTrack(index) {
        if (index < 0 || index >= this.playlist.length) return;
        
        this.currentTrackIndex = index;
        const track = this.playlist[index];
        
        // Actualizar UI
        this.currentSongTitle.textContent = track.name;
        this.currentSongArtist.textContent = track.extension.toUpperCase();
        
        // Actualizar lista de reproducción
        this.updatePlaylistUI();
        
        // Cargar audio
        this.audio.src = `/Music/Play?fileName=${encodeURIComponent(track.fileName)}`;
        this.audio.load();
        
        // Actualizar portada del álbum
        this.updateAlbumCover();
    }

    updatePlaylistUI() {
        const items = this.playlistEl.querySelectorAll('.list-group-item');
        items.forEach((item, index) => {
            item.classList.toggle('active', index === this.currentTrackIndex);
        });
    }

    updateAlbumCover() {
        this.albumCover.innerHTML = '<i class="fas fa-music fa-3x text-muted"></i>';
    }

    togglePlayPause() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        if (this.playlist.length === 0) {
            this.showMessage('No hay canciones para reproducir', 'warning');
            return;
        }
        
        this.audio.play().catch(error => {
            console.error('Error reproduciendo audio:', error);
            this.showMessage('Error reproduciendo la canción', 'error');
        });
    }

    pause() {
        this.audio.pause();
    }

    previousTrack() {
        if (this.playlist.length === 0) return;
        
        let newIndex = this.currentTrackIndex - 1;
        if (newIndex < 0) newIndex = this.playlist.length - 1;
        
        this.loadTrack(newIndex);
        if (this.isPlaying) {
            this.play();
        }
    }

    nextTrack() {
        if (this.playlist.length === 0) return;
        
        let newIndex;
        if (this.isShuffled) {
            newIndex = Math.floor(Math.random() * this.playlist.length);
        } else {
            newIndex = this.currentTrackIndex + 1;
            if (newIndex >= this.playlist.length) newIndex = 0;
        }
        
        this.loadTrack(newIndex);
        if (this.isPlaying) {
            this.play();
        }
    }

    toggleShuffle() {
        this.isShuffled = !this.isShuffled;
        this.shuffleBtn.classList.toggle('btn-primary', this.isShuffled);
        this.shuffleBtn.classList.toggle('btn-outline-secondary', !this.isShuffled);
    }

    setVolume(volume) {
        this.volume = volume;
        this.audio.volume = volume;
    }

    seekTo(event) {
        if (!this.audio.duration) return;
        
        const rect = this.progressBar.getBoundingClientRect();
        const pos = (event.clientX - rect.left) / rect.width;
        this.audio.currentTime = pos * this.audio.duration;
    }

    updateProgress() {
        if (!this.audio.duration) return;
        
        const progress = (this.audio.currentTime / this.audio.duration) * 100;
        this.progressBar.style.width = `${progress}%`;
        
        this.currentTimeEl.textContent = this.formatTime(this.audio.currentTime);
    }

    updateDuration() {
        this.totalTimeEl.textContent = this.formatTime(this.audio.duration);
    }

    onPlay() {
        this.isPlaying = true;
        this.playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
        this.albumCover.classList.add('playing');
    }

    onPause() {
        this.isPlaying = false;
        this.playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
        this.albumCover.classList.remove('playing');
    }

    formatTime(seconds) {
        if (isNaN(seconds)) return '0:00';
        
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    handleKeyboard(event) {
        switch(event.code) {
            case 'Space':
                event.preventDefault();
                this.togglePlayPause();
                break;
            case 'ArrowLeft':
                event.preventDefault();
                this.previousTrack();
                break;
            case 'ArrowRight':
                event.preventDefault();
                this.nextTrack();
                break;
            case 'ArrowUp':
                event.preventDefault();
                this.setVolume(Math.min(1, this.volume + 0.1));
                this.volumeSlider.value = this.volume * 100;
                break;
            case 'ArrowDown':
                event.preventDefault();
                this.setVolume(Math.max(0, this.volume - 0.1));
                this.volumeSlider.value = this.volume * 100;
                break;
        }
    }

    showMessage(message, type = 'info') {
        // Crear notificación temporal
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
        notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        // Auto-remover después de 3 segundos
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }
}

// Inicializar el reproductor cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.musicPlayer = new MusicPlayer();
});




