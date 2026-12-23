# FITSInn

Place where your FITS files feel good.

## Purpose

FITSInn is an easy-to-use tool for storing and analyzing technical metadata extracted by characterisation tools
like [FITS](https://projects.iq.harvard.edu/fits/).

![FITSInn Screenshot](docs/img.png)

### Key Features:

- **Intuitive User Interface**: Enhanced user experience through a sleek and streamlined interface.
- **File Characterisation**: Analyze uploaded files using FITS without storing the original files.
- **Data Analysis Tools**:
    - Advanced filtering,
    - Drill-down capabilities,
    - Property value aggregations,
    - Distribution visualizations,
    - Sampling options.
- **Conflict Management**: Resolve metadata conflicts effortlessly.
- **Automation Support**: Comes with a REST API to integrate into your workflows.

---

## Installation

### Docker Compose

Run this command from the repository root to build the web client and start the services.

```bash
docker compose up -d --build
```

Open [FITSInn](http://localhost:8080). The `db-docker-init` job exits with code 0
once ClickHouse is ready and the schema is initialized. REST starts after this job succeeds.

FITS 1.5 includes x86-64 MediaInfo libraries, so Docker needs amd64 emulation on ARM hosts.
The FITS worker processes one file at a time to avoid concurrent initialization of FFIdent.
Additional uploads wait in the queue.

### Upgrade

Back up any collections you want to keep. After updating the checkout, run

```bash
docker compose pull --ignore-buildable
docker compose up -d --build
```

Use `docker compose stop` to stop the app. Running `docker compose down` detaches the
anonymous ClickHouse volume, so a subsequent start will use a fresh database.

### Local Development Build

To build REST, FITS and the web client locally, run

```bash
docker compose -f docker-compose.clickhouse.dev.yaml up --build
```

---

### Uploading Files to FITSInn

#### Using Bash:

```bash
bash ./utils/fileupload.sh http://localhost:8082 ~/path/to/files collection_name
```

#### Using Python:

Ensure you have the `requests` library installed. Then run:

```python
python ./utils/fileupload.py http://localhost:8082/multipleupload ~/path/to/files 100 3 collection_name
```

- **URL**: `http://localhost:8082` is suitable for local deployments.
- **Path to Files**: Replace `~/path/to/files` with the actual directory path containing the files.
- **Collection Name**: Replace `collection_name` with a name for your collection.

---

## Reporting Issues

If you encounter any issues while using FITSInn, please report them on GitHub:

[Submit an Issue](https://github.com/datascience/fitsinn/issues)

---

## License

FITSInn is released under the MIT license. For more details, see the [LICENSE](LICENSE) file.