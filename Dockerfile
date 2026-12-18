FROM nginx:alpine
COPY index.html styles.css app.js voice.js cards.html cards.css cards-data.js cards.js /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
