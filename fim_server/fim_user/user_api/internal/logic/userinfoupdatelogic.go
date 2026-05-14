package logic

import (
	"context"
	"errors"
	"fim_server/common/models/ctype"
	"fim_server/fim_user/user_api/internal/svc"
	"fim_server/fim_user/user_api/internal/types"
	"fim_server/fim_user/user_models"
	"fim_server/utils/maps"
	"github.com/zeromicro/go-zero/core/logx"
	"golang.org/x/crypto/bcrypt"
)

type UserInfoUpdateLogic struct {
	logx.Logger
	ctx    context.Context
	svcCtx *svc.ServiceContext
}

func NewUserInfoUpdateLogic(ctx context.Context, svcCtx *svc.ServiceContext) *UserInfoUpdateLogic {
	return &UserInfoUpdateLogic{
		Logger: logx.WithContext(ctx),
		ctx:    ctx,
		svcCtx: svcCtx,
	}
}

func (l *UserInfoUpdateLogic) UserInfoUpdate(req *types.UserInfoUpdateRequest) (resp *types.UserInfoUpdateResponse, err error) {
	userMaps := maps.RefToMap(*req, "user")
	if len(userMaps) != 0 {
		var user user_models.UserModel
		err = l.svcCtx.DB.Take(&user, req.UserID).Error
		if err != nil {
			return nil, errors.New("用户不存在")
		}

		err = l.svcCtx.DB.Model(&user).Updates(userMaps).Error
		if err != nil {
			logx.Error(userMaps)
			logx.Error(err)
			return nil, errors.New("用户信息更新失败")
		}
	}
	userConfMaps := maps.RefToMap(*req, "user_conf")
	if len(userConfMaps) != 0 {
		var userConf user_models.UserConfModel
		err = l.svcCtx.DB.Take(&userConf, "user_id = ?", req.UserID).Error
		if err != nil {
			return nil, errors.New("用户配置不存在")
		}

		verificationQuestion, ok := userConfMaps["verification_question"]
		if ok {
			delete(userConfMaps, "verification_question")
			data := ctype.VerificationQuestion{}
			maps.MapToStrcut(verificationQuestion.(map[string]any), &data)
			l.svcCtx.DB.Model(&userConf).Updates(&user_models.UserConfModel{
				VerificationQuestion: &data,
			})
		}

		// 保险箱密码 bcrypt 哈希
		if safePin, ok := userConfMaps["safe_pin"]; ok && safePin != nil {
			pinStr := safePin.(string)
			if pinStr != "" {
				hash, err := bcrypt.GenerateFromPassword([]byte(pinStr), bcrypt.DefaultCost)
				if err != nil {
					return nil, errors.New("密码加密失败")
				}
				userConfMaps["safe_pin"] = string(hash)
			}
		}

		err = l.svcCtx.DB.Model(&userConf).Updates(userConfMaps).Error

		if err != nil {
			logx.Error(userConfMaps)
			logx.Error(err)
			return nil, errors.New("用户信息更新失败")
		}
	}
	return
}
