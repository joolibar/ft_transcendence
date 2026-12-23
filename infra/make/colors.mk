################################################################################
#                                    COLORS                                    #
################################################################################

# The palette of the Miga design system. The values are the ones in
# frontend/src/styles/tokens/tokens.css: this file is not generated, so if a
# colour changes in Figma, change it here too.
#
#   C_PINK      gamba-500   #ff5470   the brand
#   C_BLUE      azul-400    #67b0f9
#   C_GREEN     verde-400   #53c48e   it worked
#   C_YELLOW    yema-200    #ffc21a   be careful
#   C_RED       rojo-600    #d92931   it failed
#   C_GRAY      tinta-500   #797179   secondary text
#
# Main texts use C_BOLD and no colour, to be readable on a dark and on a light
# terminal.

C_RESET     = \033[0m
C_BOLD      = \033[1m

ifneq (,$(filter truecolor 24bit,$(COLORTERM)))
# The terminal can show any colour: the exact values
C_PINK      = \033[38;2;255;84;112m
C_BLUE      = \033[38;2;103;176;249m
C_GREEN     = \033[38;2;83;196;142m
C_YELLOW    = \033[38;2;255;194;26m
C_RED       = \033[38;2;217;41;49m
C_GRAY      = \033[38;2;121;113;121m
else
# The terminal has 256 colours: the closest ones
C_PINK      = \033[38;5;203m
C_BLUE      = \033[38;5;75m
C_GREEN     = \033[38;5;78m
C_YELLOW    = \033[38;5;214m
C_RED       = \033[38;5;160m
C_GRAY      = \033[38;5;243m
endif

# Prints what it receives. Takes the colours out when the output is not a
# terminal (CI, a file) or when NO_COLOR is set (https://no-color.org).
#   printf '%b\n' "$(C_PINK)Hello$(C_RESET)" | $(PAINT)
PAINT       = if [ -t 1 ] && [ -z "$$NO_COLOR" ] && [ "$$TERM" != "dumb" ]; \
              then cat; \
              else sed "s/$$(printf '\033')\[[0-9;]*m//g"; fi
