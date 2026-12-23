################################################################################
#                                   MESSAGES                                   #
################################################################################

# Use them in a rule as $(call step,Some text). The text cannot have commas,
# double quotes or backticks, because it goes inside double quotes in the shell.

# A step that starts
step = printf '%b\n' "\n$(C_BRAND)  ›  $(C_RESET)$(C_BOLD)$(1)$(C_RESET)" | $(PAINT)

# The result: it worked, be careful, it failed
ok   = printf '%b\n' "\n$(C_GREEN)  ✓  $(C_RESET)$(C_BOLD)$(1)$(C_RESET)\n" | $(PAINT)
warn = printf '%b\n' "\n$(C_YELLOW)  !  $(C_RESET)$(C_BOLD)$(1)$(C_RESET)" | $(PAINT)
fail = printf '%b\n' "\n$(C_RED)  ✗  $(C_RESET)$(C_BOLD)$(1)$(C_RESET)\n" | $(PAINT)

# A command and what it does: $(call hint,make logs,follow the logs)
hint = printf '     %b%-12s%b%b\n' "$(C_BRAND)" "$(1)" "$(C_GRAY)" "$(2)$(C_RESET)" | $(PAINT)
