# Practice target for the real lab engine (step 2). Runs ONLY under a sandboxed runtime or dedicated VM,
# because the lab is started with --privileged on purpose (module.json: lab.isolation = "sandboxed").
FROM alpine:3.20
RUN apk add --no-cache util-linux libcap e2fsprogs
CMD ["sh"]
