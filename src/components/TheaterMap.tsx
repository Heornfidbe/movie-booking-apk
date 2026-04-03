import React from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { Theatre } from '../types';
import { Colors } from '../constants/colors';

interface TheaterMapProps {
    theatres?: Theatre[];
    height?: number | string;
    showData?: Record<string, string[]>; // theatreId -> movieTitles
    pickMode?: boolean;
    initialLocation?: { latitude: number; longitude: number };
    onLocationPick?: (lat: number, lng: number) => void;
    onTheaterSelect?: (theatreId: string) => void;
}

export const TheaterMap: React.FC<TheaterMapProps> = ({
    theatres = [],
    height = 300,
    showData,
    pickMode = false,
    initialLocation,
    onLocationPick,
    onTheaterSelect
}) => {
    // Filter theaters with coordinates
    const mapTheatres = theatres.filter(t => t.latitude && t.longitude);

    // Calculate center
    let centerLat = 19.0760; // Default Mumbai
    let centerLng = 72.8777;

    if (initialLocation) {
        centerLat = initialLocation.latitude;
        centerLng = initialLocation.longitude;
    } else if (mapTheatres.length > 0) {
        centerLat = mapTheatres.reduce((acc, t) => acc + (t.latitude || 0), 0) / mapTheatres.length;
        centerLng = mapTheatres.reduce((acc, t) => acc + (t.longitude || 0), 0) / mapTheatres.length;
    }

    const mapHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
            body { margin: 0; padding: 0; background: #f8f9fa; }
            #map { height: 100vh; width: 100vw; }
            .leaflet-container { background: #f8f9fa; border-radius: 12px; }
            .popup-content { color: #333; font-family: sans-serif; min-width: 150px; }
            .movie-list { font-size: 11px; color: #666; margin-top: 4px; border-top: 1px solid #eee; padding-top: 4px; margin-bottom: 8px; }
            .book-btn { 
                background: ${Colors.primary}; 
                color: white; 
                border: none; 
                padding: 6px 12px; 
                border-radius: 6px; 
                font-weight: bold; 
                font-size: 12px;
                width: 100%;
                cursor: pointer;
                display: block;
                text-align: center;
                text-decoration: none;
            }
        </style>
    </head>
    <body>
        <div id="map"></div>
        <script>
            var map = L.map('map', {
                zoomControl: true,
                attributionControl: false
            }).setView([${centerLat}, ${centerLng}], 12);

            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
                maxZoom: 19
            }).addTo(map);

            var icon = L.icon({
                iconUrl: 'https://cdn-icons-png.flaticon.com/512/2809/2809590.png',
                iconSize: [32, 32],
                iconAnchor: [16, 32],
                popupAnchor: [0, -32]
            });

            function bookTheater(id) {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'BOOK_THEATER', id: id }));
            }

            ${!pickMode ? mapTheatres.map(t => {
        const movies = showData?.[t.id] || [];
        const moviesHtml = movies.length > 0
            ? `<div class='movie-list'><b>Now playing:</b><br>${movies.join(', ')}</div>`
            : '';
        return `
                L.marker([${t.latitude}, ${t.longitude}], { icon: icon })
                    .addTo(map)
                    .bindPopup("<div class='popup-content'><b>${t.name}</b><br>${t.location}${moviesHtml}<button class='book-btn' onclick='bookTheater(\\"${t.id}\\")'>Book Show</button></div>");
                `;
    }).join('') : `
                var marker = L.marker([${centerLat}, ${centerLng}], { icon: icon, draggable: true }).addTo(map);
                
                function updateCoords(lat, lng) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'PICK_LOCATION', latitude: lat, longitude: lng }));
                }

                marker.on('dragend', function(e) {
                    var latlng = marker.getLatLng();
                    updateCoords(latlng.lat, latlng.lng);
                });

                map.on('click', function(e) {
                    marker.setLatLng(e.latlng);
                    updateCoords(e.latlng.lat, e.latlng.lng);
                });
            `}
        </script>
    </body>
    </html>
    `;

    return (
        <View style={[styles.container, { height: height as any }]}>
            <WebView
                originWhitelist={['*']}
                source={{ html: mapHtml }}
                style={styles.map}
                scrollEnabled={pickMode}
                startInLoadingState={true}
                onMessage={(event) => {
                    try {
                        const data = JSON.parse(event.nativeEvent.data);
                        if (data.type === 'PICK_LOCATION' && onLocationPick) {
                            onLocationPick(data.latitude, data.longitude);
                        } else if (data.type === 'BOOK_THEATER' && onTheaterSelect) {
                            onTheaterSelect(data.id);
                        }
                    } catch (e) { }
                }}
                renderLoading={() => (
                    <View style={styles.loading}>
                        <ActivityIndicator color={Colors.primary} />
                    </View>
                )}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        marginVertical: 16,
        backgroundColor: '#f8f9fa',
    },
    map: {
        flex: 1,
    },
    loading: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#f8f9fa',
        alignItems: 'center',
        justifyContent: 'center',
    }
});
