# Builds the list of `make help` from the comments in the Makefile:
#
#   ##@ App                     starts a section
#   up: ... ## Start the app    a command and its description
#
# `colours` has one colour per section, separated by spaces.

BEGIN { total = split(colours, colour, " ") }

/^##@ / {
	section++
	current = colour[(section - 1) % total + 1]
	printf "\n  %s●%s  %s%s%s\n", current, reset, bold, substr($0, 5), reset
}

/^[a-z]+:.*## / {
	name = $0
	sub(/:.*/, "", name)
	text = $0
	sub(/.*## /, "", text)
	printf "     %s%-10s%s %s\n", current, name, reset, text
}
