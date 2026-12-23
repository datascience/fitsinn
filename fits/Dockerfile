FROM tomcat:8.5.93-jre11

ENV CATALINA_BASE=/usr/local/tomcat
ENV FITS_PORT=8080


RUN apt-get update && \
    apt-get install -y --no-install-recommends file unzip libmediainfo0v5 python-is-python3 && \
    rm -rf /var/lib/apt/lists/

# Let JNA load the system libraries. The bundled Linux binaries are x86-64 only.
RUN wget -nv https://github.com/harvard-lts/fits/releases/download/1.6.0/fits-1.6.0.zip && \
    unzip -q fits-1.6.0.zip -d /fits/ -x 'tools/mediainfo/linux/*.so*' && \
    rm fits-1.6.0.zip

RUN wget -nv https://github.com/harvard-lts/FITSservlet/releases/download/2.1.0/fits-service-2.1.0.war -O $CATALINA_BASE/webapps/fits.war


RUN echo 'fits.home=/fits/' >> ${CATALINA_BASE}/conf/catalina.properties
RUN echo "shared.loader=/fits/lib/*.jar" >> $CATALINA_BASE/conf/catalina.properties
RUN echo "http.port=${FITS_PORT}" >> $CATALINA_BASE/conf/catalina.properties

# FITSservlet writes ../logs/fits-service.log relative to CATALINA_BASE.
RUN install -d -o 1001 /usr/local/logs \
    && chown -R 1001 ${CATALINA_BASE} \
    && chmod -R "g+rwX" ${CATALINA_BASE}

EXPOSE 8080
USER 1001
ENTRYPOINT ["catalina.sh"]
CMD ["run"]

