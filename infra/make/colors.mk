################################################################################
#                                    COLORS                                    #
################################################################################

# The terminal colours closest to the palette of the Miga design system.
# Main texts use C_BOLD instead of white, to be readable on light terminals too.

# Reset
C_RESET     = \033[0m

# Text
C_BOLD      = \033[1m
C_GRAY      = \033[38;5;243m

# Palette
C_BRAND     = \033[38;5;203m
C_GREEN     = \033[38;5;71m
C_YELLOW    = \033[38;5;214m
C_RED       = \033[38;5;167m
C_BLUE      = \033[38;5;75m

# Prints what it receives. Takes the colours out when the output is not a
# terminal (CI, a file) or when NO_COLOR is set (https://no-color.org).
#   printf '%b\n' "$(C_BRAND)Hello$(C_RESET)" | $(PAINT)
PAINT       = if [ -t 1 ] && [ -z "$$NO_COLOR" ] && [ "$$TERM" != "dumb" ]; \
              then cat; \
              else sed "s/$$(printf '\033')\[[0-9;]*m//g"; fi
