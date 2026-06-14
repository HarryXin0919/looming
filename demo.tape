# Generate the README demo GIF:  vhs demo.tape  →  assets/demo.gif
# Needs https://github.com/charmbracelet/vhs and looming on PATH (npm i -g looming, or `npm link` in this repo).
# Records a REAL run via --dry-run, so it calls no model and costs nothing.

Output assets/demo.gif

Set FontSize 15
Set Width 1100
Set Height 660
Set Padding 18
Set Theme "Catppuccin Mocha"

Type "looming init" Sleep 400ms Enter
Sleep 1200ms
Type "looming status" Sleep 400ms Enter
Sleep 1600ms
Type "looming run --dry-run --max-iterations 1" Sleep 400ms Enter
Sleep 3500ms
