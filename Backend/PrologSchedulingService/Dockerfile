FROM swipl:latest
WORKDIR /app
COPY . .
EXPOSE 5182
CMD ["swipl", "-s", "server.pl", "-g", "server(5182)", "-t", "halt"]