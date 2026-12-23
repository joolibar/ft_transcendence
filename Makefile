# ============================================================================ #
#  Miga · Makefile                                                             #
#                                                                              #
#  make         builds and starts the whole app with Docker                    #
#  make help    lists every command                                            #
#                                                                              #
#  Works with GNU Make 3.81 (the one in macOS) or newer.                       #
#                                                                              #
#  To add a command: put it in its section, describe it after two hashes       #
#  (make help reads the text from there) and add its name to .PHONY.           #
# ============================================================================ #

.DEFAULT_GOAL := all
.NOTPARALLEL:
.PHONY: all up down re ps logs install dev db check clean help
.PHONY: banner docker-check

# ---------------------------------- Settings -------------------------------- #

COMPOSE     := docker compose
COMPOSE_DEV := $(COMPOSE) -f docker-compose.yml -f docker-compose.dev.yml

# make logs service=api    follow one service only
# make clean FORCE=1       delete without asking
service ?=
FORCE   ?=

# ----------------------------------- Style ---------------------------------- #

# Colours as shell variables. They stay empty when the output is not a terminal
# (CI, a file) or when NO_COLOR is set (https://no-color.org).
# 203 is the terminal colour closest to brand/primary (#ff5470).
STYLE = if [ -t 1 ] && [ -z "$$NO_COLOR" ] && [ "$$TERM" != "dumb" ]; then \
	esc=$$(printf '\033'); \
	brand="$$esc[38;5;203m"; bold="$$esc[1m"; dim="$$esc[2m"; \
	green="$$esc[32m"; yellow="$$esc[33m"; red="$$esc[31m"; reset="$$esc[0m"; \
	fi

# Messages, used as $(call step,Some text). The text goes inside double quotes
# in the shell, so it cannot have commas, double quotes or backticks. Keep the
# braces around the colours: without them, the old Bash in macOS breaks the symbols.
step = $(STYLE); printf '\n%s\n' "$${brand}▸$${reset} $${bold}$(1)$${reset}"
ok   = $(STYLE); printf '\n%s\n\n' "$${green}✔$${reset} $(1)"
warn = $(STYLE); printf '\n%s\n' "$${yellow}!$${reset} $(1)"
fail = $(STYLE); printf '\n%s\n\n' "$${red}✘$${reset} $(1)"

##@ App

all: up

up: banner docker-check .env ## Build and start every service (same as just make)
	@$(call step,Building and starting Miga)
	@$(COMPOSE) up --build --detach --wait || { \
		$(call fail,Miga did not start. Run make logs to see why.); exit 1; }
	@port=$${HTTPS_PORT:-$$(grep -E '^HTTPS_PORT=' .env | cut -d= -f2)}; \
	$(call ok,Miga is running at $${bold}https://localhost:$${port:-8443}$${reset})

down: docker-check ## Stop every service (data is kept)
	@$(call step,Stopping Miga)
	@$(COMPOSE) down

re: banner down up ## Restart everything from a fresh build

ps: docker-check ## Show the state of every service
	@$(COMPOSE) ps

logs: docker-check ## Follow the logs (only one service: make logs service=api)
	@$(COMPOSE) logs --follow $(service)

##@ Development

install: ## Install the dependencies
	@$(call step,Installing the dependencies)
	@pnpm install

dev: db ## Start the database, the API and the web with hot reload
	@$(call step,Starting the API and the web. Press Ctrl+C to stop them.)
	@pnpm dev

db: docker-check .env ## Start only the database, on localhost:5432
	@$(call step,Starting the database)
	@$(COMPOSE_DEV) up --detach --wait db

check: db ## Run the same code checks as CI, before you push
	@$(call step,Format)
	@pnpm format:check
	@$(call step,Lint)
	@pnpm lint
	@$(call step,Types)
	@pnpm typecheck
	@$(call step,Tests and coverage)
	@pnpm test:coverage
	@$(call step,Build)
	@pnpm build
	@$(call ok,Every check passed. You can push.)

##@ Cleaning

clean: docker-check ## Delete the containers, database, certificates and images
	@if [ -t 0 ] && [ -z "$(FORCE)" ]; then \
		$(call warn,This deletes your local Miga database for good.); \
		printf '  Continue? [y/N] '; read -r answer; \
		case "$$answer" in \
			y|Y|yes) ;; \
			*) $(call fail,Cancelled. Nothing was deleted.); exit 1 ;; \
		esac; \
	fi
	@$(call step,Deleting what Miga created in Docker)
	@$(COMPOSE) down --volumes --rmi local --remove-orphans

##@ Help

help: banner ## Show this list
	@$(STYLE); \
	printf '  Usage: %s\n' "$${bold}make$${reset} $${brand}<command>$${reset}"; \
	awk -v brand="$$brand" -v bold="$$bold" -v reset="$$reset" ' \
		/^##@ / { printf "\n  %s%s%s\n", bold, substr($$0, 5), reset } \
		/^[a-z]+:.*## / { \
			name = $$0; sub(/:.*/, "", name); \
			text = $$0; sub(/.*## /, "", text); \
			printf "    %s%-9s%s %s\n", brand, name, reset, text \
		}' $(MAKEFILE_LIST); \
	echo

# ---------------------------------- Internal -------------------------------- #

# Without a description, so they do not show in make help.

banner:
	@$(STYLE); \
	printf '%s\n' \
		"" \
		"            $${brand}●$${reset}" \
		"  $${bold}█▀▀█▀▀█   █   █▀▀▀█   ▀▀▀█$${reset}" \
		"  $${bold}█  █  █   █   █   █   █▀▀█$${reset}   $${dim}Decide where to eat,$${reset}" \
		"  $${bold}▀  ▀  ▀   ▀   ▀▀▀▀█   ▀▀▀▀$${reset}   $${dim}together.$${reset}" \
		"                $${bold}▀▀▀▀▀$${reset}" \
		""

docker-check:
	@if ! command -v docker >/dev/null 2>&1; then \
		$(call fail,Docker is not installed. See docs/guides/setup.md); exit 1; \
	elif ! docker info >/dev/null 2>&1; then \
		$(call fail,Docker is not running. Open Docker Desktop and try again. On Linux see docs/guides/setup.md); exit 1; \
	fi

.env:
	@cp .env.example .env
	@$(call warn,Created .env from .env.example. Change its passwords and secrets and run make re.)
