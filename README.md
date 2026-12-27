# Nine Threads

A Sudoku game that explains its hints.

## How to play
Open `index.html` in a web browser, or visit the hosted site. No installation is needed.

1. Choose a level and press **New puzzle**.
2. Select an empty cell, then type a digit or use the number buttons.
3. Stuck? Press **Hint** up to three times:
   - the technique to look for
   - where to look
   - the answer, with the reason

The game counts the techniques you needed help with, and steers later hints towards practising them when it can. These counts are stored only in your browser.

## How it works
| Concept | Where it is used |
|---|---|
| Backtracking search | Building a completed grid |
| Constraint propagation | Candidate lists, locked candidates, naked pairs |
| Rule-based inference | Each hint comes with the rule that justifies it |
| Learner model | A count of the help needed per technique. It currently guides only the two single-digit techniques. |

Every puzzle can be solved by logic alone, without guessing, and has exactly one solution.

