import json
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import connection
from django.shortcuts import reverse

import pytest
from rest_framework.status import HTTP_200_OK

from baserow.contrib.database.fields.handler import FieldHandler
from baserow.contrib.database.fields.registries import field_type_registry
from baserow.contrib.database.fields.utils import DeferredForeignKeyUpdater
from baserow.contrib.database.rows.handler import RowHandler
from baserow.core.registries import ImportExportConfig


@pytest.mark.django_db
def test_json_field_stores_native_json_values(data_fixture):
    user = data_fixture.create_user()
    table = data_fixture.create_database_table(user=user)
    field = data_fixture.create_json_field(table=table, name="payload")
    row_handler = RowHandler()
    model = table.get_model(attribute_names=True)

    value = {
        "name": "Ada",
        "active": True,
        "count": 3,
        "tags": ["math", "code"],
        "nested": {"empty": None},
    }
    row = row_handler.create_row(
        user=user, table=table, values={"payload": value}, model=model
    )

    row.refresh_from_db()
    assert row.payload == value
    assert model._meta.get_field(field.model_attribute_name).db_type(connection) == "jsonb"

    empty_string_row = row_handler.create_row(
        user=user, table=table, values={"payload": ""}, model=model
    )
    empty_string_row.refresh_from_db()
    assert empty_string_row.payload == ""


@pytest.mark.django_db
@pytest.mark.parametrize("value", [{1, 2, 3}, float("nan")])
def test_json_field_rejects_non_json_serializable_python_values(data_fixture, value):
    user = data_fixture.create_user()
    table = data_fixture.create_database_table(user=user)
    data_fixture.create_json_field(table=table, name="payload")
    row_handler = RowHandler()
    model = table.get_model(attribute_names=True)

    with pytest.raises(ValidationError):
        row_handler.create_row(
            user=user,
            table=table,
            values={"payload": value},
            model=model,
        )


@pytest.mark.django_db
def test_json_field_api_round_trip(api_client, data_fixture):
    user, jwt_token = data_fixture.create_user_and_token()
    table = data_fixture.create_database_table(user=user)
    field = data_fixture.create_json_field(table=table, name="payload")
    value = {
        "status": "ok",
        "items": [{"id": 1, "enabled": True}, {"id": 2, "enabled": False}],
    }

    response = api_client.post(
        reverse("api:database:rows:list", kwargs={"table_id": table.id}),
        {f"field_{field.id}": value},
        format="json",
        HTTP_AUTHORIZATION=f"JWT {jwt_token}",
    )

    assert response.status_code == HTTP_200_OK
    assert response.json()[f"field_{field.id}"] == value

    response = api_client.get(
        reverse("api:database:rows:list", kwargs={"table_id": table.id}),
        format="json",
        HTTP_AUTHORIZATION=f"JWT {jwt_token}",
    )

    assert response.status_code == HTTP_200_OK
    assert response.json()["results"][0][f"field_{field.id}"] == value


@pytest.mark.django_db
def test_json_field_export_value(data_fixture):
    table = data_fixture.create_database_table()
    field = data_fixture.create_json_field(table=table, name="payload")
    field_type = field_type_registry.get_by_model(field)
    field_object = {"field": field, "type": field_type, "name": "payload"}
    value = {"name": "Ada", "numbers": [1, 2, 3]}

    assert field_type.get_export_value(None, field_object) == ""
    assert field_type.get_export_value(value, field_object) == json.dumps(
        value, ensure_ascii=False
    )
    assert field_type.get_export_value(value, field_object, rich_value=True) == value


@pytest.mark.django_db
def test_convert_text_field_to_json_field(data_fixture):
    user = data_fixture.create_user()
    table = data_fixture.create_database_table(user=user)
    field = data_fixture.create_text_field(table=table, order=1, name="payload")
    model = table.get_model(attribute_names=True)
    model.objects.create(
        order=Decimal("1"), payload='{"name": "Ada", "items": [1, 2]}'
    )
    model.objects.create(order=Decimal("2"), payload='["first", true, null]')
    model.objects.create(order=Decimal("3"), payload="plain text")
    model.objects.create(order=Decimal("4"), payload="")

    field = FieldHandler().update_field(user=user, field=field, new_type_name="json")

    model = table.get_model(attribute_names=True)
    rows = list(model.objects.order_by("order"))
    assert getattr(rows[0], field.model_attribute_name) == {
        "name": "Ada",
        "items": [1, 2],
    }
    assert getattr(rows[1], field.model_attribute_name) == ["first", True, None]
    assert getattr(rows[2], field.model_attribute_name) == "plain text"
    assert getattr(rows[3], field.model_attribute_name) is None


@pytest.mark.django_db
def test_import_export_json_field(data_fixture):
    id_mapping = {}
    field = data_fixture.create_json_field(name="Payload")
    field_type = field_type_registry.get_by_model(field)

    serialized = field_type.export_serialized(field)
    imported_field = field_type.import_serialized(
        field.table,
        serialized,
        ImportExportConfig(include_permission_data=True),
        id_mapping,
        DeferredForeignKeyUpdater(),
    )

    assert imported_field.id != field.id
    assert imported_field.name == field.name
    assert id_mapping["database_fields"][field.id] == imported_field.id
