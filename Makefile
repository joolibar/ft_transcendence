################################################################################
#                                                                              #
#                               MIGA · MAKEFILE                                #
#                                                                              #
#    make           Build and start the whole app with Docker                  #
#    make help      List every command                                         #
#                                                                              #
#    Works with GNU Make 3.81 (the one in macOS) or newer.                     #
#                                                                              #
#    To add a command, put it in its section, describe it after two hashes     #
#    (make help reads the text from there) and add its name to PHONY TARGETS.  #
#                                                                              #
################################################################################

.DEFAULT_GOAL   := all
.NOTPARALLEL:

################################################################################
#                                    CONFIG                                    #
################################################################################

# Docker Compose. The second one also opens the database port on this computer.
COMPOSE         = docker compose
COMPOSE_DEV     = $(COMPOSE) -f docker-compose.yml -f docker-compose.dev.yml

# Options
#   make logs service=api    follow one service only
#   make clean FORCE=1       delete without asking
service         ?=
FORCE           ?=

################################################################################
#                                   VISUALS                                    #
################################################################################

MK_DIR          = infra/make

include $(MK_DIR)/colors.mk
include $(MK_DIR)/messages.mk
include $(MK_DIR)/banners.mk

# One colour per section in make help
HELP_COLORS     = $(C_BRAND) $(C_GREEN) $(C_YELLOW) $(C_BLUE)

################################################################################
#                                     APP                                      #
################################################################################
##@ App

all: up

up: banner docker-check .env ## Build and start every service (same as just make)
	@$(call step,Building and starting Miga)
	@$(COMPOSE) up --build --detach --wait || { \
		$(call fail,Miga did not start. Run make logs to see why.); exit 1; }
	@port=$${HTTPS_PORT:-$$(grep -E '^HTTPS_PORT=' .env | cut -d= -f2)}; \
	$(call ok,Miga is running at https://localhost:$${port:-8443})
	@$(call hint,make ps,state of every service)
	@$(call hint,make logs,follow the logs)
	@$(call hint,make down,stop Miga)
	@echo

down: docker-check ## Stop every service (data is kept)
	@$(call step,Stopping Miga)
	@$(COMPOSE) down

re: banner down up ## Restart everything from a fresh build

ps: docker-check ## Show the state of every service
	@$(COMPOSE) ps

logs: docker-check ## Follow the logs (only one service: make logs service=api)
	@$(COMPOSE) logs --follow $(service)

################################################################################
#                                 DEVELOPMENT                                  #
################################################################################
##@ Development

install: ## Install the dependencies
	@$(call step,Installing the dependencies)
	@pnpm install

dev: dev-banner db ## Start the database, the API and the web with hot reload
	@$(call step,Starting the API and the web. Press Ctrl+C to stop them.)
	@pnpm dev

db: docker-check .env ## Start only the database, on localhost:5432
	@$(call step,Starting the database)
	@$(COMPOSE_DEV) up --detach --wait db

check: db ## Run the same code checks as CI, before you push
	@$(call step,1/5  Format)
	@pnpm format:check
	@$(call step,2/5  Lint)
	@pnpm lint
	@$(call step,3/5  Types)
	@pnpm typecheck
	@$(call step,4/5  Tests and coverage)
	@pnpm test:coverage
	@$(call step,5/5  Build)
	@pnpm build
	@$(call ok,Every check passed. You can push.)

################################################################################
#                                   CLEANING                                   #
################################################################################
##@ Cleaning

clean: docker-check ## Delete the containers, database, certificates and images
	@if [ -t 0 ] && [ -z "$(FORCE)" ]; then \
		$(call warn,This deletes your local Miga database for good.); \
		printf '     Continue? [y/N] '; read -r answer; \
		case "$$answer" in \
			y|Y|yes) ;; \
			*) $(call fail,Cancelled. Nothing was deleted.); exit 1 ;; \
		esac; \
	fi
	@$(call step,Deleting what Miga created in Docker)
	@$(COMPOSE) down --volumes --rmi local --remove-orphans
	@$(call ok,Clean. Run make to start again.)

################################################################################
#                                     HELP                                     #
################################################################################
##@ Help

help: banner ## Show this list
	@printf '%b\n' "\n  Usage  $(C_BOLD)make$(C_RESET) $(C_BRAND)<command>$(C_RESET)" | $(PAINT)
	@awk -v colours='$(HELP_COLORS)' -v bold='$(C_BOLD)' -v reset='$(C_RESET)' \
		-f $(MK_DIR)/help.awk $(firstword $(MAKEFILE_LIST)) | $(PAINT)
	@echo

################################################################################
#                                INTERNAL RULES                                #
################################################################################

# They have no description, so make help does not show them.

banner:
	@printf '%b\n' "$$BANNER" | $(PAINT)

dev-banner:
	@printf '%b\n' "$$DEV_BANNER" | $(PAINT)

# Stops with a clear message when Docker is missing or closed
docker-check:
	@if ! command -v docker >/dev/null 2>&1; then \
		$(call fail,Docker is not installed. See docs/guides/setup.md); exit 1; \
	elif ! docker info >/dev/null 2>&1; then \
		$(call fail,Docker is not running. Open Docker Desktop and try again.); \
		$(call hint,Linux,see docs/guides/setup.md); echo; exit 1; \
	fi

# Creates .env the first time
.env:
	@cp .env.example .env
	@$(call warn,Created .env. Change its passwords and secrets and run make re.)

################################################################################
#                                PHONY TARGETS                                 #
################################################################################

.PHONY: all up down re ps logs
.PHONY: install dev db check
.PHONY: clean help
.PHONY: banner dev-banner docker-check
