# Security Policy

## Supported versions

Only the latest released version receives fixes.

## Reporting a vulnerability

Please do not open a public issue. Report it privately through GitHub: the repository's **Security** tab →
**Report a vulnerability**. You will get an answer within a week.

## Scope

aiup-pi runs inside pi with the permissions of the user. Skills instruct the model to read and write project files
and to run the bundled Python scripts. Relevant reports include, for example, the extension loading files or code
from outside its package based on project content, or the CLI passing untrusted input to a shell.

Vulnerabilities in pi itself belong to [pi](https://github.com/earendil-works/pi); those in the AIUP skills to the
[AI Unified Process Marketplace](https://github.com/AI-Unified-Process/marketplace).
