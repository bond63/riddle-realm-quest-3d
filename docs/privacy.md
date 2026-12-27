# Privacy

This page describes what the code does today. It is not legal advice, and it is not yet a public privacy policy.

## Kept in the player's browser
Progress, grade, question history, stickers, settings, the picture detail this device can manage, and typed quest answers (the last 60). It also keeps each explorer's name with their level in each subject and the questions they missed. Clearing the browser's data deletes them. Children sharing one browser also share this data, and any of them can open the Trail Journal from the pause menu.

## Voice recordings
Recording is optional, and the browser asks for permission first. A recording stays in memory, is never sent or saved, and is deleted when the quest ends.

## Teacher review page
`teachers.html` is for adults and is separate from the game. Notes stay in the teacher's browser until they press Send. Then their name or initials, what they teach (optional) and their notes go to Netlify, where the site owner can read them. Delete reviews there once they are no longer needed.

## Outside services
The game has no analytics, ads or accounts. However, loading it contacts other companies, and they can see the visitor's internet address:

| Service | Used for |
|---|---|
| The website host (Netlify) | Delivering the game |
| Google Fonts | Lettering |
| cdnjs, unpkg and the Tailwind website | Code libraries |
| PeerJS | Connecting two devices. Used only in two-device play, which also shares explorer names and game progress between them |

"Read to me" uses the browser's own voice. Some browsers may use an online voice service for this.

**To fix before launch:** the privacy note on the title screen should mention these services, or the libraries and fonts should be stored with the game so that most are no longer contacted.
