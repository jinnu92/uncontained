# Practice target for the real lab engine (step 2): secrets baked into image configuration.
FROM python:3.12-slim
ENV DB_PASSWORD=Winter2026! PAYMENT_API_KEY=CSL{env-is-not-a-vault}
CMD ["python", "-c", "import time; time.sleep(1e9)"]
