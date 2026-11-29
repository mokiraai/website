# Mokira CMS on Reboot Cloud: one container runs the backend and serves
# the built web app at `/`, same-origin. The layout is Reboot's canonical
# one; the base image's version matches the `reboot==` pin.
FROM ghcr.io/reboot-dev/reboot-base:1.7.2

WORKDIR /app

# Dependencies first, so changes elsewhere don't reinstall them.
# `requirements.lock` is `uv export --no-dev --no-hashes --no-emit-project`.
COPY requirements.lock requirements.txt
RUN pip install -r requirements.txt

# The API, the config and the frontend's sources, then the generated
# code (backend and React), so a stale local `frontend/api/` never wins.
COPY api/ api/
COPY .rbtrc .rbtrc
COPY frontend/ frontend/
RUN rbt generate

# The web app, built into `frontend/dist/web/`, which the backend serves.
RUN cd frontend && npm ci && npm run build

COPY backend/src/ backend/src/

CMD ["rbt", "serve", "run"]
