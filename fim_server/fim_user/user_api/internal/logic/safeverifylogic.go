package logic

import (
	"context"
	"errors"
	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"
	"fim_server/fim_user/user_models"

	"github.com/zeromicro/go-zero/core/logx"
	"golang.org/x/crypto/bcrypt"
)

type SafeVerifyLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewSafeVerifyLogic(ctx context.Context, svcCtx *svc.ServiceContext) *SafeVerifyLogic {
	return &SafeVerifyLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *SafeVerifyLogic) SafeVerify(req *types.SafeVerifyRequest) (resp *types.SafeVerifyResponse, err error) {
	var conf user_models.UserConfModel
	err = l.svcCtx.DB.Take(&conf, "user_id = ?", req.UserID).Error
	if err != nil {
		return nil, errors.New("用户配置不存在")
	}
	if conf.SafePin == "" {
		return &types.SafeVerifyResponse{Valid: false}, errors.New("未设置保险箱密码")
	}
	err = bcrypt.CompareHashAndPassword([]byte(conf.SafePin), []byte(req.Pin))
	if err != nil {
		return &types.SafeVerifyResponse{Valid: false}, nil
	}
	return &types.SafeVerifyResponse{Valid: true}, nil
}
