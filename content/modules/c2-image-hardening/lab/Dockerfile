# Practice target for the real lab engine (step 2): an image with a "deleted" secret in an earlier layer.
FROM alpine:3.20
WORKDIR /app
RUN printf 'NODE_ENV=production\nDB_URL=postgres://api@db:5432/shop\nAPI_TOKEN=CSL{deleted-is-not-gone}\n' > /app/.env
RUN rm /app/.env
CMD ["sh"]
