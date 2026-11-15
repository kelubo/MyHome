import os
import re
from datetime import datetime

from flask import Flask, request, jsonify, abort

try:
    from flask_sqlalchemy import SQLAlchemy
    HAVE_SQLA = True
except Exception:
    HAVE_SQLA = False

app = Flask(__name__)
# 集成模式由 docker-compose 注入 DATABASE_URL（PostgreSQL）；本地缺省回退到 SQLite
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'sqlite:///./household.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app) if HAVE_SQLA else None
COLLECTION_RE = re.compile(r'^[a-zA-Z][a-zA-Z0-9_-]{0,59}$')


# ───────────────────────── 数据模型 ─────────────────────────
# 一个通用表承载多个原型应用的数据：collection 区分应用内的集合，
# data 原样保存前端行（JSON），避免为每个小应用单独建表。
class Item(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    collection = db.Column(db.String(60), nullable=False, index=True)
    data = db.Column(db.JSON, nullable=False, default=dict)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


def _json(it):
    row = dict(it.data or {})
    row['id'] = str(it.id)
    return row


def _check(collection):
    if not COLLECTION_RE.match(collection or ''):
        abort(400)


# ───────────────────────── 通用 ─────────────────────────
@app.after_request
def _cors(resp):
    resp.headers['Access-Control-Allow-Origin'] = '*'
    resp.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,DELETE,OPTIONS'
    resp.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    return resp


@app.route('/health')
def health():
    counts = {}
    if HAVE_SQLA:
        from sqlalchemy import func
        rows = db.session.query(Item.collection, func.count(Item.id)).group_by(Item.collection).all()
        counts = {c: n for c, n in rows}
    return jsonify(ok=True, collections=counts)


# ───────────────────────── 通用集合 API ─────────────────────────
@app.route('/items/<collection>', methods=['GET'])
def list_items(collection):
    _check(collection)
    rows = Item.query.filter_by(collection=collection).order_by(Item.id.asc()).all()
    return jsonify([_json(r) for r in rows])


@app.route('/items/<collection>', methods=['POST'])
def create_item(collection):
    _check(collection)
    data = request.get_json(force=True, silent=True) or {}
    if not isinstance(data, dict):
        return jsonify(error='body must be an object'), 400
    data = dict(data)
    data.pop('id', None)
    it = Item(collection=collection, data=data)
    db.session.add(it)
    db.session.commit()
    return jsonify(_json(it)), 201


@app.route('/items/<collection>/<int:iid>', methods=['GET'])
def get_item(collection, iid):
    _check(collection)
    it = Item.query.filter_by(collection=collection, id=iid).first()
    if not it:
        abort(404)
    return jsonify(_json(it))


@app.route('/items/<collection>/<int:iid>', methods=['PUT'])
def update_item(collection, iid):
    _check(collection)
    it = Item.query.filter_by(collection=collection, id=iid).first()
    if not it:
        abort(404)
    data = request.get_json(force=True, silent=True) or {}
    if not isinstance(data, dict):
        return jsonify(error='body must be an object'), 400
    merged = dict(it.data or {})
    for k, v in data.items():
        if k != 'id':
            merged[k] = v
    it.data = merged
    db.session.commit()
    return jsonify(_json(it))


@app.route('/items/<collection>/<int:iid>', methods=['DELETE'])
def delete_item(collection, iid):
    _check(collection)
    it = Item.query.filter_by(collection=collection, id=iid).first()
    if not it:
        abort(404)
    db.session.delete(it)
    db.session.commit()
    return jsonify(ok=True)


# ───────────────────────── 启动初始化 ─────────────────────────
if HAVE_SQLA:
    with app.app_context():
        db.create_all()


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
