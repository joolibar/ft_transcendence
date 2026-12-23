################################################################################
#                                   BANNERS                                    #
################################################################################

# `make banner` and `make dev-banner` print them. The frame is 76 columns wide:
# keep every line the same length when you change a text.

# The top of every banner: the Miga logo, with the crumb on the i, and a line
# with the four main colours. $(1) is the colour of the frame.
define WORDMARK
$(1)╭──────────────────────────────────────────────────────────────────────────╮
$(1)│                                                                          │
$(1)│$(C_RESET)                              $(C_PINK)▗▟██▙▖                                      $(1)│
$(1)│$(C_RESET)                              $(C_PINK)██▛███                                      $(1)│
$(1)│$(C_RESET)                              $(C_PINK)▝▜██▛▘                                      $(1)│
$(1)│$(C_RESET)             $(C_BOLD)▗▟█████▄▄█████▙▖   ▗▟█   ▗▟████████   ▗▟████████$(C_RESET)             $(1)│
$(1)│$(C_RESET)             $(C_BOLD)████▛▜████▛▜████  ▟███  ▟███▛▀▜████  ▟███▛▀▜████$(C_RESET)             $(1)│
$(1)│$(C_RESET)             $(C_BOLD)████  ████  ████  ████  ███▌  ▐████  ███▌  ▐████$(C_RESET)             $(1)│
$(1)│$(C_RESET)             $(C_BOLD)████  ████  ████  ████  ▜███▙▄▟████  ▜███▙▄▟████$(C_RESET)             $(1)│
$(1)│$(C_RESET)             $(C_BOLD)▜██▛  ▜██▛  ▜██▛  ▜██▛   ▝▜████████   ▝▜████████$(C_RESET)             $(1)│
$(1)│$(C_RESET)             $(C_BOLD)                          ▄▄▄▄▟████             $(C_RESET)             $(1)│
$(1)│$(C_RESET)             $(C_BOLD)                          ▜██████▛▘             $(C_RESET)             $(1)│
$(1)│                                                                          │
$(1)├$(C_PINK)━━━━━━━━━━━━━━━━━━$(C_BLUE)━━━━━━━━━━━━━━━━━━━$(C_GREEN)━━━━━━━━━━━━━━━━━━━$(C_YELLOW)━━━━━━━━━━━━━━━━━━$(1)┤
endef

define BANNER
$(call WORDMARK,$(C_PINK))
$(C_PINK)│$(C_RESET)                      $(C_BOLD)Decide where to eat, together$(C_RESET)                       $(C_PINK)│
$(C_PINK)│$(C_RESET)           $(C_GRAY)carlopez • joolibar • lbellmas • mcullell • shimi-be$(C_RESET)           $(C_PINK)│
$(C_PINK)│$(C_RESET)                  $(C_GRAY)ft_transcendence • 42 Barcelona • 2026$(C_RESET)                  $(C_PINK)│
$(C_PINK)╰──────────────────────────────────────────────────────────────────────────╯$(C_RESET)
endef
export BANNER

define DEV_BANNER
$(call WORDMARK,$(C_BLUE))
$(C_BLUE)│$(C_RESET)                        $(C_BOLD)● ● ●  DEVELOPMENT  ● ● ●$(C_RESET)                         $(C_BLUE)│
$(C_BLUE)│$(C_RESET)                  $(C_GRAY)Web :5173 • API :3000 • Database :5432$(C_RESET)                  $(C_BLUE)│
$(C_BLUE)╰──────────────────────────────────────────────────────────────────────────╯$(C_RESET)
endef
export DEV_BANNER
