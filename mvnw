#!/bin/sh
# Maven Wrapper script

set -e

BASE_DIR=$(cd "$(dirname "$0")" && pwd)

if [ -n "$JAVA_HOME" ]; then
    JAVACMD="$JAVA_HOME/bin/java"
else
    JAVACMD="java"
fi

exec "$JAVACMD" $MAVEN_OPTS \
    -classpath "$BASE_DIR/.mvn/wrapper/maven-wrapper.jar" \
    "-Dmaven.multiModuleProjectDirectory=$BASE_DIR" \
    org.apache.maven.wrapper.MavenWrapperMain "$@"
