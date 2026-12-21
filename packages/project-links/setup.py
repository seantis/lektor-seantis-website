from setuptools import setup

setup(
    name="lektor-project-links",
    version="0.1",
    install_requires=["Babel", "beautifulsoup4"],
    py_modules=["lektor_project_links"],
    entry_points={
        "lektor.plugins": [
            "project-links = lektor_project_links:ProjectLinksPlugin",
        ]
    },
)
