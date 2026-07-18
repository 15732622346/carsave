@echo off
echo Changing directory to carsave_vue...
cd /D "%~dp0"

echo Formatting and Linting carsave_vue project...
echo Running yarn lint --fix...
call yarn lint --fix
echo Running yarn format...
call yarn format

echo Building carsave_vue project (H5)...
call yarn build

IF ERRORLEVEL 1 (
    echo Build failed for carsave_vue.
) ELSE (
    echo Build successful for carsave_vue. Output in dist/ directory.
)
pause