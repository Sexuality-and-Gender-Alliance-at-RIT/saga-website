FROM nginx:alpine

RUN rm -rf /usr/share/nginx/html/*

COPY index.html about.html events.html contact.html 404.html /usr/share/nginx/html/
COPY components/ /usr/share/nginx/html/components/
COPY images/ /usr/share/nginx/html/images/

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80