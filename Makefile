.PHONY: lint build test

lint:
	cd ../.. && npm run lint -- --filter=usuarios

build:
	cd ../.. && npm run build

test:
	cd ../.. && npm test -- --filter=usuarios
